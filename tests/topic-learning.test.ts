import assert from "node:assert/strict";
import test from "node:test";
import {
  getNextReviewAt,
  isAcceptedPracticeAnswer,
  isTopicReviewDue,
  isTopicReviewStore,
  topicLearningCycles,
  type TopicReviewProgress,
} from "../src/lib/topic-learning";

test("guided learning cycles cover the first Python foundations", () => {
  assert.deepEqual(
    topicLearningCycles.map((cycle) => cycle.topicId),
    [
      "python-and-interpreter",
      "print-and-input",
      "variables-and-assignment",
    ],
  );
  for (const cycle of topicLearningCycles) {
    assert.ok(cycle.simpleExplanation.length > 0);
    assert.ok(cycle.example.length > 0);
    assert.ok(cycle.prediction.options.includes(cycle.prediction.answer));
    assert.ok(cycle.practice.acceptedAnswers.length > 0);
    assert.ok(cycle.review.options.includes(cycle.review.answer));
  }
});

test("practice accepts equivalent whitespace but rejects incorrect code", () => {
  assert.equal(
    isAcceptedPracticeAnswer("  score  =  score + 1 ", [
      "score = score + 1",
    ]),
    true,
  );
  assert.equal(
    isAcceptedPracticeAnswer("score = score + 2", ["score = score + 1"]),
    false,
  );
  assert.equal(
    isAcceptedPracticeAnswer("name=input('Your name: ')", [
      'name = input("Your name: ")',
      "name = input('Your name: ')",
      "name=input('Your name: ')",
    ]),
    true,
  );
});

test("review reminders use increasingly spaced intervals", () => {
  const day = 24 * 60 * 60 * 1000;
  assert.equal(getNextReviewAt(1000, 0), 1000 + day);
  assert.equal(getNextReviewAt(1000, 1), 1000 + 3 * day);
  assert.equal(getNextReviewAt(1000, 2), 1000 + 7 * day);
  assert.equal(getNextReviewAt(1000, 99), 1000 + 30 * day);

  const progress: TopicReviewProgress = {
    completedAt: 1000,
    reviewCount: 0,
    nextReviewAt: 1000 + day,
  };
  assert.equal(isTopicReviewDue(progress, 1000 + day - 1), false);
  assert.equal(isTopicReviewDue(progress, 1000 + day), true);
});

test("saved review data accepts known topics and rejects invalid records", () => {
  assert.equal(
    isTopicReviewStore({
      "python-and-interpreter": {
        completedAt: 1000,
        reviewCount: 0,
        nextReviewAt: 1000 + 24 * 60 * 60 * 1000,
      },
    }),
    true,
  );
  assert.equal(isTopicReviewStore({ "unknown-topic": {} }), false);
  assert.equal(
    isTopicReviewStore({
      "python-and-interpreter": {
        completedAt: "yesterday",
        reviewCount: -1,
        nextReviewAt: NaN,
      },
    }),
    false,
  );
});
