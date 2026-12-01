"use client";

import { useSyncExternalStore } from "react";
import {
  isSavedLearningPlan,
  learnerPlanStorageKey,
  type SavedLearningPlan,
} from "./learner-plan";

type LearnerPlanSnapshot = {
  plan: SavedLearningPlan | null;
  error: string | null;
  ready: boolean;
};

const initialSnapshot: LearnerPlanSnapshot = {
  plan: null,
  error: null,
  ready: false,
};
let snapshot = initialSnapshot;
let loaded = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function loadSnapshot() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;

  try {
    const serialized = window.localStorage.getItem(learnerPlanStorageKey);
    if (serialized === null) {
      snapshot = { plan: null, error: null, ready: true };
      return;
    }

    const value: unknown = JSON.parse(serialized);
    if (!isSavedLearningPlan(value)) {
      snapshot = {
        plan: null,
        error: "Your saved learning path has invalid data.",
        ready: true,
      };
      return;
    }
    snapshot = { plan: value, error: null, ready: true };
  } catch {
    snapshot = {
      plan: null,
      error: "Your saved learning path could not be read from this browser.",
      ready: true,
    };
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  loadSnapshot();
  return snapshot;
}

function getServerSnapshot() {
  return initialSnapshot;
}

export function useSavedLearningPlan() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function saveLearningPlan(plan: SavedLearningPlan) {
  window.localStorage.setItem(learnerPlanStorageKey, JSON.stringify(plan));
  loaded = true;
  snapshot = { plan, error: null, ready: true };
  notifyListeners();
}
