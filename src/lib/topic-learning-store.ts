"use client";

import { useSyncExternalStore } from "react";
import {
  isTopicReviewStore,
  topicReviewStorageKey,
  type TopicReviewProgress,
  type TopicReviewStore,
} from "./topic-learning";

type TopicReviewSnapshot = {
  progress: TopicReviewStore;
  error: string | null;
  ready: boolean;
  now: number;
};

const initialSnapshot: TopicReviewSnapshot = {
  progress: {},
  error: null,
  ready: false,
  now: 0,
};
let snapshot = initialSnapshot;
let loaded = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function refreshReviewClock() {
  if (!snapshot.ready) return;
  const now = Date.now();
  if (now === snapshot.now) return;
  snapshot = { ...snapshot, now };
  notifyListeners();
}

function loadSnapshot() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;

  try {
    const serialized = window.localStorage.getItem(topicReviewStorageKey);
    if (serialized === null) {
      snapshot = { progress: {}, error: null, ready: true, now: Date.now() };
      return;
    }

    const value: unknown = JSON.parse(serialized);
    if (!isTopicReviewStore(value)) {
      snapshot = {
        progress: {},
        error: "Saved lesson reviews have invalid data.",
        ready: true,
        now: Date.now(),
      };
      return;
    }
    snapshot = { progress: value, error: null, ready: true, now: Date.now() };
  } catch {
    snapshot = {
      progress: {},
      error: "Lesson review progress could not be read from this browser.",
      ready: true,
      now: Date.now(),
    };
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  refreshReviewClock();
  window.addEventListener("focus", refreshReviewClock);
  document.addEventListener("visibilitychange", refreshReviewClock);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("focus", refreshReviewClock);
    document.removeEventListener("visibilitychange", refreshReviewClock);
  };
}

function getSnapshot() {
  loadSnapshot();
  return snapshot;
}

function getServerSnapshot() {
  return initialSnapshot;
}

export function useTopicReviewStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function saveTopicReviewProgress(
  topicId: string,
  progress: TopicReviewProgress,
) {
  loadSnapshot();
  const updatedProgress = { ...snapshot.progress, [topicId]: progress };
  try {
    window.localStorage.setItem(
      topicReviewStorageKey,
      JSON.stringify(updatedProgress),
    );
  } catch {
    snapshot = {
      ...snapshot,
      error: "Lesson review progress could not be saved in this browser.",
    };
    notifyListeners();
    throw new Error("Lesson review progress could not be saved.");
  }
  loaded = true;
  snapshot = {
    progress: updatedProgress,
    error: null,
    ready: true,
    now: Date.now(),
  };
  notifyListeners();
}
