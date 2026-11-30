import type { LearningStore, Level } from "./learning";

export type BackendEvidence =
  | { kind: "lesson_studied" }
  | {
      kind: "prediction" | "application" | "explanation" | "recall";
      correct: boolean;
    }
  | { kind: "level_assessment"; level: 1 | 2; correct: boolean }
  | { kind: "level_challenge"; level: 2; correct: boolean };

type JsonRecord = Record<string, unknown>;

const demoLearnerId = "00000000-0000-0000-0000-000000000001";
const loopTopicId = "python-loops";

function getApiBaseUrl() {
  return process.env.NEXT_PUBLIC_LOGICFORGE_API_URL?.replace(/\/+$/, "") || null;
}

function asRecord(value: unknown, label: string): JsonRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`The learning API returned an invalid ${label}.`);
  }
  return value as JsonRecord;
}

function readBoolean(value: unknown, label: string) {
  if (typeof value !== "boolean") {
    throw new Error(`The learning API returned an invalid ${label}.`);
  }
  return value;
}

function readCount(value: unknown, label: string) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(`The learning API returned an invalid ${label}.`);
  }
  return value;
}

function isLevel(value: unknown): value is Level {
  return value === 1 || value === 2 || value === 3;
}

export function mapBackendProgress(value: unknown): LearningStore {
  const response = asRecord(value, "progress response");
  const learner = asRecord(response.learner, "learner");
  const topic = asRecord(response.topic, "topic");
  const levels = response.levels;

  if (!isLevel(learner.active_level)) {
    throw new Error("The learning API returned an invalid active level.");
  }
  if (!Array.isArray(levels)) {
    throw new Error("The learning API returned invalid level progress.");
  }

  const levelRecords = levels.map((item) => asRecord(item, "level progress"));
  const getLevel = (level: Level) => {
    const result = levelRecords.find((item) => item.level === level);
    if (!result) {
      throw new Error(`The learning API omitted Level ${level} progress.`);
    }
    return result;
  };
  const levelOne = getLevel(1);
  const levelTwo = getLevel(2);
  const levelThree = getLevel(3);
  const state = topic.state;
  if (
    state !== "not studied" &&
    state !== "studied" &&
    state !== "understood" &&
    state !== "retained" &&
    state !== "needs revision"
  ) {
    throw new Error("The learning API returned an invalid topic state.");
  }

  return {
    activeLevel: learner.active_level,
    progress: {
      studied: readBoolean(topic.studied, "studied state"),
      correctPredictions: readCount(topic.correct_predictions, "prediction count"),
      successfulApplications: readCount(
        topic.successful_applications,
        "application count",
      ),
      successfulExplanations: readCount(
        topic.successful_explanations,
        "explanation count",
      ),
      recallAttempts: readCount(topic.recall_attempts, "recall count"),
      successfulRecall:
        state === "retained" &&
        readCount(topic.successful_recalls, "successful recall count") > 0,
      needsRevision: readBoolean(topic.needs_revision, "revision state"),
      levelOneAssessment: readBoolean(
        levelOne.assessment_passed,
        "Level 1 assessment state",
      ),
      levelTwoChallenge: readBoolean(
        levelTwo.challenge_passed,
        "Level 2 challenge state",
      ),
      levelTwoAssessment: readBoolean(
        levelTwo.assessment_passed,
        "Level 2 assessment state",
      ),
      levelOneCompleted: readBoolean(levelOne.completed, "Level 1 completion"),
      levelTwoCompleted: readBoolean(levelTwo.completed, "Level 2 completion"),
      levelTwoUnlocked: readBoolean(levelTwo.unlocked, "Level 2 unlock state"),
      levelThreeUnlocked: readBoolean(
        levelThree.unlocked,
        "Level 3 unlock state",
      ),
    },
  };
}

async function requestProgress(path: string, init?: RequestInit) {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) return null;

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const responseText = await response.text();
  let payload: unknown;

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      throw new Error("The learning API returned invalid JSON.");
    }
  }

  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? payload.detail
        : null;
    throw new Error(
      typeof detail === "string"
        ? detail
        : `The learning API request failed (${response.status}).`,
    );
  }

  return mapBackendProgress(payload);
}

export function isLearningApiConfigured() {
  return getApiBaseUrl() !== null;
}

export function fetchDemoProgress() {
  return requestProgress("/api/v1/demo");
}

export function postLearningEvidence(evidence: BackendEvidence) {
  return requestProgress(
    `/api/v1/learners/${demoLearnerId}/topics/${loopTopicId}/evidence`,
    { method: "POST", body: JSON.stringify(evidence) },
  );
}

export function activateBackendLevel(level: Level) {
  return requestProgress(
    `/api/v1/learners/${demoLearnerId}/levels/${level}/activate`,
    { method: "POST" },
  );
}
