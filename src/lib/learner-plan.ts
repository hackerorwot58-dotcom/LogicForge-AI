import {
  courseTracks,
  getCourseTopic,
  type CourseStage,
  type CourseTrack,
} from "./curriculum";

export const learnerPlanStorageKey = "logicforge-personalized-path-v1";

export const learningStyles = [
  {
    id: "explanations",
    label: "Clear step-by-step explanations",
    prompt: "short, clear explanations before each new concept",
  },
  {
    id: "examples",
    label: "Examples first",
    prompt: "small worked examples before explanations",
  },
  {
    id: "practice",
    label: "Practice and quick checks",
    prompt: "frequent practice and short understanding checks",
  },
  {
    id: "projects",
    label: "Small hands-on projects",
    prompt: "small practical projects that apply each concept",
  },
] as const;

export type LearningStyle = (typeof learningStyles)[number]["id"];

export const studyTimeOptions = [
  { hours: 2, label: "1-2 hours" },
  { hours: 4, label: "3-4 hours" },
  { hours: 6, label: "5-6 hours" },
  { hours: 9, label: "7+ hours" },
] as const;

export type StudyHours = (typeof studyTimeOptions)[number]["hours"];

export type LearnerProfile = {
  nickname: string;
  experience: CourseStage;
  goal: CourseTrack;
  weeklyHours: StudyHours;
  learningStyle: LearningStyle;
};

export type LearningPathStep = {
  topicId: string;
  reason: string;
};

export type PersonalizedLearningPath = {
  title: string;
  summary: string;
  steps: LearningPathStep[];
};

export type SavedLearningPlan = {
  profile: LearnerProfile;
  path: PersonalizedLearningPath;
  completedTopicIds: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isCourseStage(value: unknown): value is CourseStage {
  return value === "Beginner" || value === "Intermediate" || value === "Advanced";
}

function isCourseTrack(value: unknown): value is CourseTrack {
  return courseTracks.some((track) => track.id === value);
}

function isStudyHours(value: unknown): value is StudyHours {
  return studyTimeOptions.some((option) => option.hours === value);
}

function isLearningStyle(value: unknown): value is LearningStyle {
  return learningStyles.some((style) => style.id === value);
}

export function isLearnerProfile(value: unknown): value is LearnerProfile {
  return (
    isRecord(value) &&
    typeof value.nickname === "string" &&
    value.nickname.length <= 40 &&
    isCourseStage(value.experience) &&
    isCourseTrack(value.goal) &&
    isStudyHours(value.weeklyHours) &&
    isLearningStyle(value.learningStyle)
  );
}

export function isPersonalizedLearningPath(
  value: unknown,
): value is PersonalizedLearningPath {
  if (
    !isRecord(value) ||
    typeof value.title !== "string" ||
    value.title.trim().length === 0 ||
    value.title.length > 100 ||
    typeof value.summary !== "string" ||
    value.summary.trim().length === 0 ||
    value.summary.length > 500 ||
    !Array.isArray(value.steps) ||
    value.steps.length < 6 ||
    value.steps.length > 10
  ) {
    return false;
  }

  const topicIds: string[] = [];
  for (const step of value.steps) {
    if (
      !isRecord(step) ||
      typeof step.topicId !== "string" ||
      !getCourseTopic(step.topicId) ||
      typeof step.reason !== "string" ||
      step.reason.trim().length === 0 ||
      step.reason.length > 240
    ) {
      return false;
    }
    topicIds.push(step.topicId);
  }

  return new Set(topicIds).size === topicIds.length;
}

export function isSavedLearningPlan(
  value: unknown,
): value is SavedLearningPlan {
  if (
    !isRecord(value) ||
    !isLearnerProfile(value.profile) ||
    !isPersonalizedLearningPath(value.path) ||
    !Array.isArray(value.completedTopicIds) ||
    !value.completedTopicIds.every((topicId) => typeof topicId === "string")
  ) {
    return false;
  }

  const pathTopicIds = new Set(value.path.steps.map((step) => step.topicId));
  return (
    value.completedTopicIds.every((topicId) => pathTopicIds.has(topicId)) &&
    new Set(value.completedTopicIds).size === value.completedTopicIds.length
  );
}
