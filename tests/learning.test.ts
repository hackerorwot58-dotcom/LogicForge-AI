import assert from "node:assert/strict";
import test from "node:test";
import {
  getNextPracticePosition,
  getLearningState,
  initialProgress,
  isPracticeAnswerCorrect,
  isLevelComplete,
  isLevelUnlocked,
  practiceQuestionSets,
  traceFrames,
  type LearningProgress,
} from "../src/lib/learning";
import { mapBackendProgress } from "../src/lib/learning-api";
import { courseTracks, getCourseTopic, pythonModules } from "../src/lib/curriculum";
import {
  isLearnerProfile,
  isPersonalizedLearningPath,
  isSavedLearningPlan,
  type LearnerProfile,
  type PersonalizedLearningPath,
} from "../src/lib/learner-plan";

test("Python course topics have unique IDs and cover every track and stage", () => {
  const topics = pythonModules.flatMap((module) => module.topics);
  const topicIds = topics.map((topic) => topic.id);

  assert.ok(topics.length >= 50);
  assert.equal(new Set(topicIds).size, topicIds.length);
  assert.ok(pythonModules.every((module) => module.topics.length > 0));
  assert.deepEqual(
    [...new Set(pythonModules.map((module) => module.track))].sort(),
    courseTracks.map((track) => track.id).sort(),
  );
  assert.deepEqual(
    [...new Set(topics.map((topic) => topic.stage))].sort(),
    ["Advanced", "Beginner", "Intermediate"],
  );
  assert.equal(getCourseTopic("python-and-interpreter")?.title, "Python and the interpreter");
  assert.equal(getCourseTopic("not-a-course-topic"), undefined);
});

test("saved learning plans accept only known topics and matching progress", () => {
  const profile: LearnerProfile = {
    nickname: "Sam",
    experience: "Beginner",
    goal: "automation",
    weeklyHours: 4,
    learningStyle: "examples",
  };
  const steps = pythonModules
    .flatMap((module) => module.topics)
    .slice(0, 8)
    .map((topic) => ({ topicId: topic.id, reason: `Learn ${topic.title} next.` }));
  const path: PersonalizedLearningPath = {
    title: "Python for your goals",
    summary: "A focused path from foundations to useful scripts.",
    steps,
  };
  const plan = {
    profile,
    path,
    completedTopicIds: [steps[0].topicId],
  };

  assert.equal(isLearnerProfile(profile), true);
  assert.equal(isPersonalizedLearningPath(path), true);
  assert.equal(isSavedLearningPlan(plan), true);
  assert.equal(
    isPersonalizedLearningPath({
      ...path,
      steps: [...steps.slice(0, 7), { topicId: "not-a-topic", reason: "Not real." }],
    }),
    false,
  );
  assert.equal(
    isSavedLearningPlan({ ...plan, completedTopicIds: ["not-in-this-path"] }),
    false,
  );
});

test("curated practice answers are valid and navigation advances across sets", () => {
  assert.equal(practiceQuestionSets.length, 6);
  assert.equal(
    practiceQuestionSets.reduce((total, set) => total + set.questions.length, 0),
    30,
  );
  const kinds = new Set<string>();
  for (const set of practiceQuestionSets) {
    assert.equal(set.questions.length, 5);
    for (const question of set.questions) {
      kinds.add(question.kind);
      if (question.options) {
        assert.ok(question.options.includes(question.answer));
        assert.equal(new Set(question.options).size, question.options.length);
      } else {
        assert.ok(
          question.kind === "missing-code" || question.kind === "algorithm",
        );
      }
    }
  }
  assert.deepEqual(
    [...kinds].sort(),
    ["algorithm", "debugging", "missing-code", "prediction"],
  );

  assert.deepEqual(getNextPracticePosition(0, 0), {
    setIndex: 0,
    questionIndex: 1,
  });
  assert.deepEqual(getNextPracticePosition(0, 4), {
    setIndex: 1,
    questionIndex: 0,
  });
  assert.deepEqual(getNextPracticePosition(1, 4), {
    setIndex: 2,
    questionIndex: 0,
  });
  assert.deepEqual(getNextPracticePosition(4, 4), {
    setIndex: 5,
    questionIndex: 0,
  });
  assert.equal(getNextPracticePosition(5, 4), null);
  assert.equal(getNextPracticePosition(6, 0), null);
});

test("typed practice answers validate code whitespace without accepting wrong code", () => {
  const question = practiceQuestionSets[3].questions[0];

  assert.equal(isPracticeAnswerCorrect(question, "x=x+2"), true);
  assert.equal(isPracticeAnswerCorrect(question, "x += 2"), true);
  assert.equal(isPracticeAnswerCorrect(question, "x = x + 3"), false);
  assert.equal(
    isPracticeAnswerCorrect(practiceQuestionSets[3].questions[2], " 1 "),
    true,
  );
  assert.equal(isPracticeAnswerCorrect(practiceQuestionSets[3].questions[2], "2"), false);
});

test("the built-in loop trace reaches x=11 and prints 7, 9, 11", () => {
  const finalFrame = traceFrames[traceFrames.length - 2];

  assert.equal(finalFrame.x, 11);
  assert.deepEqual(finalFrame.output, [7, 9, 11]);
  assert.deepEqual(
    traceFrames.filter((frame) => frame.i !== null && frame.line === 2).map((frame) => frame.i),
    [0, 1, 2],
  );
});

test("lesson completion alone is studied, not understood or retained", () => {
  const progress = { ...initialProgress, studied: true };

  assert.equal(getLearningState(progress), "studied");
  assert.equal(isLevelUnlocked(2, progress), false);
});

test("recall assessment alone cannot complete Level 1 without prediction and application", () => {
  const recallOnly = {
    ...initialProgress,
    studied: true,
    successfulRecall: true,
    levelOneAssessment: true,
  };

  assert.equal(isLevelComplete(1, recallOnly), false);
  assert.equal(isLevelUnlocked(2, recallOnly), false);
});

test("understanding requires prediction and application; successful recall retains", () => {
  const studied = { ...initialProgress, studied: true };
  const predictionOnly = { ...studied, correctPredictions: 1 };
  const understood = { ...predictionOnly, successfulApplications: 1 };
  const retained = {
    ...understood,
    successfulRecall: true,
    levelOneAssessment: true,
  };

  assert.equal(getLearningState(studied), "studied");
  assert.equal(getLearningState(predictionOnly), "studied");
  assert.equal(getLearningState(understood), "understood");
  assert.equal(getLearningState(retained), "retained");
  assert.equal(isLevelUnlocked(2, retained), true);
});

test("a correct explanation can support understanding and Level 1 completion", () => {
  const progress: LearningProgress = {
    ...initialProgress,
    studied: true,
    correctPredictions: 1,
    successfulExplanations: 1,
    successfulRecall: true,
    levelOneAssessment: true,
  };

  assert.equal(getLearningState(progress), "retained");
  assert.equal(isLevelComplete(1, progress), true);
  assert.equal(isLevelUnlocked(2, progress), true);
});

test("failed recall needs revision and does not unlock the next world", () => {
  const progress: LearningProgress = {
    ...initialProgress,
    studied: true,
    correctPredictions: 1,
    successfulApplications: 1,
    needsRevision: true,
    levelOneAssessment: true,
  };

  assert.equal(getLearningState(progress), "needs revision");
  assert.equal(isLevelUnlocked(2, progress), false);
});

test("Developer World stays locked until both Hacker World requirements are met", () => {
  const levelTwoOnly = {
    ...initialProgress,
    levelTwoChallenge: true,
    levelTwoAssessment: true,
  };
  const levelOneComplete: LearningProgress = {
    ...initialProgress,
    studied: true,
    correctPredictions: 1,
    successfulApplications: 1,
    successfulRecall: true,
    levelOneAssessment: true,
  };
  const challengeComplete = { ...levelOneComplete, levelTwoChallenge: true };
  const levelTwoComplete = { ...challengeComplete, levelTwoAssessment: true };

  assert.equal(isLevelUnlocked(3, levelTwoOnly), false);
  assert.equal(isLevelComplete(1, levelOneComplete), true);
  assert.equal(isLevelUnlocked(3, levelOneComplete), false);
  assert.equal(isLevelUnlocked(3, challengeComplete), false);
  assert.equal(isLevelUnlocked(3, levelTwoComplete), true);
});

test("completed worlds stay unlocked after a later recall needs revision", () => {
  const progress: LearningProgress = {
    ...initialProgress,
    studied: true,
    correctPredictions: 1,
    successfulApplications: 1,
    successfulRecall: false,
    needsRevision: true,
    levelOneAssessment: true,
    levelOneCompleted: true,
    levelTwoUnlocked: true,
  };

  assert.equal(isLevelComplete(1, progress), true);
  assert.equal(isLevelUnlocked(2, progress), true);
});

test("backend progress maps evidence and persisted level unlocks", () => {
  const store = mapBackendProgress({
    learner: { active_level: 2 },
    topic: {
      studied: true,
      state: "retained",
      correct_predictions: 1,
      successful_applications: 1,
      successful_explanations: 1,
      recall_attempts: 1,
      successful_recalls: 1,
      needs_revision: false,
    },
    levels: [
      { level: 1, completed: true, unlocked: true, assessment_passed: true },
      {
        level: 2,
        completed: false,
        unlocked: true,
        challenge_passed: false,
        assessment_passed: false,
      },
      {
        level: 3,
        completed: false,
        unlocked: false,
        challenge_passed: false,
        assessment_passed: false,
      },
    ],
  });

  assert.equal(store.activeLevel, 2);
  assert.equal(store.progress.successfulExplanations, 1);
  assert.equal(store.progress.successfulRecall, true);
  assert.equal(isLevelUnlocked(2, store.progress), true);
  assert.equal(isLevelUnlocked(3, store.progress), false);
});
