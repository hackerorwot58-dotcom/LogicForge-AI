"use client";

import { useSyncExternalStore } from "react";
import {
  initialStore,
  isStoredLearningStore,
  type LearningStore,
  type Level,
} from "@/lib/learning";
import {
  activateBackendLevel as activateRemoteLevel,
  fetchDemoProgress,
  isLearningApiConfigured,
  postLearningEvidence,
  type BackendEvidence,
} from "@/lib/learning-api";

const storageKey = "logicforge-learning-v1";
type BackendStatus = "local" | "connecting" | "connected" | "error";
type LearningSnapshot = {
  store: LearningStore;
  storageError: boolean;
  backendStatus: BackendStatus;
  backendError: string | null;
};

const initialSnapshot: LearningSnapshot = {
  store: initialStore,
  storageError: false,
  backendStatus: "local",
  backendError: null,
};
type StoreChange = (current: LearningStore) => LearningStore;

let snapshot: LearningSnapshot = initialSnapshot;
let loaded = false;
let connectionPromise: Promise<boolean> | null = null;
let backendWriteQueue: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

function withProgression(store: LearningStore): LearningStore {
  const progress = store.progress;
  const levelOneCompleted =
    progress.levelOneCompleted === true ||
    (progress.studied &&
      progress.correctPredictions > 0 &&
      progress.successfulApplications > 0 &&
      progress.successfulRecall &&
      !progress.needsRevision &&
      progress.levelOneAssessment);
  const levelTwoUnlocked =
    progress.levelTwoUnlocked === true || levelOneCompleted;
  const levelTwoCompleted =
    progress.levelTwoCompleted === true ||
    (levelTwoUnlocked &&
      progress.levelTwoChallenge &&
      progress.levelTwoAssessment);

  return {
    ...store,
    progress: {
      ...progress,
      levelOneCompleted,
      levelTwoUnlocked,
      levelTwoCompleted,
      levelThreeUnlocked:
        progress.levelThreeUnlocked === true || levelTwoCompleted,
    },
  };
}

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The learning API request failed.";
}

function saveStore(store: LearningStore, backendStatus: BackendStatus, backendError: string | null) {
  let storageError = snapshot.storageError;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(store));
  } catch {
    storageError = true;
  }
  snapshot = { store, storageError, backendStatus, backendError };
  notifyListeners();
}

function loadSnapshot() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;

    const parsed: unknown = JSON.parse(saved);
    if (isStoredLearningStore(parsed)) {
      snapshot = { ...snapshot, store: withProgression(parsed) };
    } else {
      snapshot = { ...snapshot, store: initialStore, storageError: true };
    }
  } catch {
    snapshot = { ...snapshot, store: initialStore, storageError: true };
  }
}

function getSnapshot() {
  loadSnapshot();
  return snapshot;
}

function getServerSnapshot() {
  return initialSnapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateLearningStore(change: StoreChange) {
  loadSnapshot();
  saveStore(
    withProgression(change(snapshot.store)),
    snapshot.backendStatus,
    snapshot.backendError,
  );
}

export function connectLearningBackend(): Promise<boolean> {
  loadSnapshot();
  if (!isLearningApiConfigured()) return Promise.resolve(false);
  if (snapshot.backendStatus === "connected") return Promise.resolve(true);
  if (connectionPromise) return connectionPromise;

  snapshot = { ...snapshot, backendStatus: "connecting", backendError: null };
  notifyListeners();

  connectionPromise = (async () => {
    try {
      const store = await fetchDemoProgress();
      if (!store) throw new Error("The learning API URL is not configured.");
      saveStore(withProgression(store), "connected", null);
      return true;
    } catch (error) {
      snapshot = {
        ...snapshot,
        backendStatus: "error",
        backendError: errorMessage(error),
      };
      notifyListeners();
      return false;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}

function enqueueBackendAction(
  action: () => Promise<LearningStore | null>,
): Promise<boolean> {
  if (!isLearningApiConfigured()) return Promise.resolve(false);

  const operation = backendWriteQueue.then(async () => {
    if (!(await connectLearningBackend())) return false;
    try {
      const store = await action();
      if (!store) throw new Error("The learning API returned no progress.");
      saveStore(withProgression(store), "connected", null);
      return true;
    } catch (error) {
      snapshot = {
        ...snapshot,
        backendStatus: "error",
        backendError: errorMessage(error),
      };
      notifyListeners();
      return false;
    }
  });
  backendWriteQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

export function recordBackendEvidence(evidence: BackendEvidence) {
  return enqueueBackendAction(() => postLearningEvidence(evidence));
}

export function activateBackendLearningLevel(level: Level) {
  return enqueueBackendAction(() => activateRemoteLevel(level));
}

export function useLearningStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
