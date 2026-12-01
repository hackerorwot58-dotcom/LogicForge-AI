"use client";

import { useState } from "react";
import {
  getNextReviewAt,
  isAcceptedPracticeAnswer,
  isTopicReviewDue,
  type TopicLearningCycle as TopicLearningCycleData,
  type TopicReviewProgress,
} from "@/lib/topic-learning";
import {
  saveTopicReviewProgress,
  useTopicReviewStore,
} from "@/lib/topic-learning-store";

type Props = {
  cycle: TopicLearningCycleData;
  onComplete?: () => void;
};

function formatReviewDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(timestamp);
}

export default function TopicLearningCycle({ cycle, onComplete }: Props) {
  const reviewState = useTopicReviewStore();
  const [step, setStep] = useState(1);
  const [predictionChoice, setPredictionChoice] = useState("");
  const [predictionFeedback, setPredictionFeedback] = useState<
    "correct" | "incorrect" | null
  >(null);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [practiceFeedback, setPracticeFeedback] = useState<
    "correct" | "incorrect" | null
  >(null);
  const [reviewChoice, setReviewChoice] = useState("");
  const [reviewFeedback, setReviewFeedback] = useState<
    "correct" | "incorrect" | null
  >(null);

  const savedProgress = reviewState.progress[cycle.topicId];
  const reviewDue =
    savedProgress !== undefined &&
    reviewState.ready &&
    isTopicReviewDue(savedProgress, reviewState.now);

  function saveProgress(progress: TopicReviewProgress) {
    try {
      saveTopicReviewProgress(cycle.topicId, progress);
      return true;
    } catch {
      return false;
    }
  }

  function finishLesson() {
    const completedAt = Date.now();
    const saved = saveProgress({
      completedAt,
      reviewCount: 0,
      nextReviewAt: getNextReviewAt(completedAt, 0),
    });
    if (saved) {
      onComplete?.();
    }
  }

  function submitReview() {
    if (!savedProgress || reviewChoice !== cycle.review.answer) {
      setReviewFeedback("incorrect");
      return;
    }

    const reviewedAt = Date.now();
    const reviewCount = savedProgress.reviewCount + 1;
    const saved = saveProgress({
      ...savedProgress,
      reviewCount,
      nextReviewAt: getNextReviewAt(reviewedAt, reviewCount),
    });
    if (saved) {
      setReviewFeedback("correct");
    }
  }

  if (!reviewState.ready) {
    return (
      <section className="topic-learning-cycle panel" aria-label="Guided lesson">
        <p role="status">Loading your saved lesson progress…</p>
      </section>
    );
  }

  if (savedProgress) {
    return (
      <section className="topic-learning-cycle panel" aria-label="Lesson review">
        <span className="eyebrow">
          {reviewDue ? "QUICK MEMORY CHECK" : "LESSON COMPLETE"}
        </span>
        {reviewDue && reviewFeedback !== "correct" ? (
          <>
            <h3>Let&apos;s bring this idea back to mind.</h3>
            <p>{cycle.review.question}</p>
            <div className="topic-cycle-options">
              {cycle.review.options.map((option) => (
                <button
                  type="button"
                  className={`topic-cycle-option ${reviewChoice === option ? "selected" : ""}`}
                  key={option}
                  onClick={() => {
                    setReviewChoice(option);
                    setReviewFeedback(null);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
            {reviewFeedback === "incorrect" && (
              <p className="topic-cycle-hint" role="status">
                Not quite. Hint: {cycle.review.hint}
              </p>
            )}
            <button
              className="button button-primary"
              type="button"
              disabled={!reviewChoice}
              onClick={submitReview}
            >
              Check my answer
            </button>
          </>
        ) : reviewFeedback === "correct" && savedProgress ? (
          <>
            <h3>Nice work — you remembered it.</h3>
            <p role="status">
              Correct! Your next review is planned for{" "}
              {formatReviewDate(savedProgress.nextReviewAt)}.
            </p>
          </>
        ) : (
          <>
            <h3>You finished this lesson.</h3>
            <p>
              Come back after {formatReviewDate(savedProgress.nextReviewAt)} for
              a quick memory check. Your review schedule is saved in this
              browser.
            </p>
          </>
        )}
        {reviewState.error && (
          <p className="topic-cycle-error" role="alert">
            {reviewState.error}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="topic-learning-cycle panel" aria-label="Guided lesson">
      <div className="topic-cycle-heading">
        <div>
          <span className="eyebrow">YOUR LEARNING CYCLE</span>
          <h3>Understand it, try it, remember it.</h3>
        </div>
        <span className="topic-cycle-step">STEP {step} OF 3</span>
      </div>

      {step === 1 && (
        <div className="topic-cycle-stage">
          <h4>1. Understand</h4>
          <p>{cycle.simpleExplanation}</p>
          <span className="topic-cycle-label">SMALL EXAMPLE</span>
          <pre>
            <code>{cycle.example}</code>
          </pre>
          <button
            className="button button-primary"
            type="button"
            onClick={() => setStep(2)}
          >
            I understand — ask me a question
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="topic-cycle-stage">
          <h4>2. Predict</h4>
          <p>{cycle.prediction.question}</p>
          <pre>
            <code>{cycle.prediction.code}</code>
          </pre>
          <div className="topic-cycle-options">
            {cycle.prediction.options.map((option) => (
              <button
                type="button"
                className={`topic-cycle-option ${predictionChoice === option ? "selected" : ""}`}
                key={option}
                onClick={() => {
                  setPredictionChoice(option);
                  setPredictionFeedback(null);
                }}
              >
                {option}
              </button>
            ))}
          </div>
          {predictionFeedback === "incorrect" && (
            <p className="topic-cycle-hint" role="status">
              Try again. Hint: {cycle.prediction.hint}
            </p>
          )}
          {predictionFeedback === "correct" && (
            <div className="topic-cycle-feedback" role="status">
              <p>{cycle.prediction.explanation}</p>
              <button
                className="button button-primary"
                type="button"
                onClick={() => setStep(3)}
              >
                Next: try it yourself
              </button>
            </div>
          )}
          {predictionFeedback !== "correct" && (
            <button
              className="button button-primary"
              type="button"
              disabled={!predictionChoice}
              onClick={() =>
                setPredictionFeedback(
                  predictionChoice === cycle.prediction.answer
                    ? "correct"
                    : "incorrect",
                )
              }
            >
              Check my prediction
            </button>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="topic-cycle-stage">
          <h4>3. Try it yourself</h4>
          <p>{cycle.practice.question}</p>
          <label htmlFor={`topic-practice-${cycle.topicId}`}>
            Your Python line
          </label>
          <textarea
            id={`topic-practice-${cycle.topicId}`}
            value={practiceAnswer}
            onChange={(event) => {
              setPracticeAnswer(event.target.value);
              setPracticeFeedback(null);
            }}
            maxLength={240}
            rows={2}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
          {practiceFeedback === "incorrect" && (
            <div className="topic-cycle-hint" role="status">
              <p>Not quite. {cycle.practice.hint}</p>
              <details>
                <summary>Show an example answer</summary>
                <code>{cycle.practice.exampleAnswer}</code>
              </details>
            </div>
          )}
          {practiceFeedback === "correct" && (
            <div className="topic-cycle-feedback" role="status">
              <p>{cycle.practice.explanation}</p>
              <button
                className="button button-primary"
                type="button"
                onClick={finishLesson}
              >
                Finish lesson and plan a review
              </button>
            </div>
          )}
          {practiceFeedback !== "correct" && (
            <button
              className="button button-primary"
              type="button"
              disabled={!practiceAnswer.trim()}
              onClick={() =>
                setPracticeFeedback(
                  isAcceptedPracticeAnswer(
                    practiceAnswer,
                    cycle.practice.acceptedAnswers,
                  )
                    ? "correct"
                    : "incorrect",
                )
              }
            >
              Check my code
            </button>
          )}
        </div>
      )}

      {reviewState.error && (
        <p className="topic-cycle-error" role="alert">
          {reviewState.error}
        </p>
      )}
    </section>
  );
}
