"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  courseTracks,
  getCourseTopic,
  pythonModules,
  type CourseStage,
  type CourseTrack,
  type CourseTopic,
} from "@/lib/curriculum";
import { topicLearningCycles } from "@/lib/topic-learning";
import TopicLearningCycle from "./topic-learning-cycle";

type TutorMessage = {
  role: "user" | "assistant";
  content: string;
};

type TutorPayload = {
  answer?: unknown;
  error?: unknown;
};

type Props = {
  initialTopicId?: string;
  pathTopicIds?: string[];
  pathReasons?: Record<string, string>;
  topicIds?: string[];
  completedTopicIds?: string[];
  learningPath?: boolean;
  onMarkTopicComplete?: (topicId: string) => void;
};

type FilterValue = "all" | CourseStage;
type TrackFilter = "all" | CourseTrack;

const totalTopics = pythonModules.reduce(
  (count, module) => count + module.topics.length,
  0,
);

function getStageFilter(value: string): FilterValue {
  switch (value) {
    case "Beginner":
    case "Intermediate":
    case "Advanced":
      return value;
    default:
      return "all";
  }
}

function getTrackFilter(value: string): TrackFilter {
  switch (value) {
    case "core":
    case "automation":
    case "data":
    case "web":
      return value;
    default:
      return "all";
  }
}

function isTutorPayload(value: unknown): value is TutorPayload {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export default function PythonCourse({
  initialTopicId,
  pathTopicIds = [],
  pathReasons = {},
  topicIds,
  completedTopicIds = [],
  learningPath = false,
  onMarkTopicComplete,
}: Props) {
  const [query, setQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<TrackFilter>("all");
  const [stageFilter, setStageFilter] = useState<FilterValue>("all");
  const [selectedTopicId, setSelectedTopicId] = useState(
    initialTopicId ?? pythonModules[0]?.topics[0]?.id ?? "",
  );
  const [question, setQuestion] = useState("");
  const [messagesByTopic, setMessagesByTopic] = useState<
    Record<string, TutorMessage[]>
  >({});
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredModules = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return pythonModules
      .filter((module) => trackFilter === "all" || module.track === trackFilter)
      .map((module) => {
        const topics = module.topics.filter((topic) => {
          const isIncluded = !topicIds || topicIds.includes(topic.id);
          const matchesStage =
            stageFilter === "all" || topic.stage === stageFilter;
          const matchesSearch =
            !normalizedQuery ||
            module.title.toLowerCase().includes(normalizedQuery) ||
            topic.title.toLowerCase().includes(normalizedQuery) ||
            topic.summary.toLowerCase().includes(normalizedQuery);
          return isIncluded && matchesStage && matchesSearch;
        });
        return { ...module, topics };
      })
      .filter((module) => module.topics.length > 0);
  }, [query, stageFilter, topicIds, trackFilter]);

  const visibleTopics = learningPath
    ? pathTopicIds
        .map((topicId) => getCourseTopic(topicId))
        .filter((topic): topic is CourseTopic => topic !== undefined)
    : filteredModules.flatMap((module) => module.topics);
  const selectedTopic =
    visibleTopics.find((topic) => topic.id === selectedTopicId) ??
    visibleTopics[0] ??
    null;
  const selectedModule = selectedTopic
    ? pythonModules.find((module) =>
        module.topics.some((topic) => topic.id === selectedTopic.id),
      )
    : undefined;
  const selectedTrack = courseTracks.find(
    (track) => track.id === selectedModule?.track,
  );
  const selectedCycle = selectedTopic
    ? topicLearningCycles.find((cycle) => cycle.topicId === selectedTopic.id)
    : undefined;
  const messages = selectedTopic
    ? messagesByTopic[selectedTopic.id] ?? []
    : [];
  const isPathTopic = selectedTopic
    ? pathTopicIds.includes(selectedTopic.id)
    : false;
  const isTopicComplete = selectedTopic
    ? completedTopicIds.includes(selectedTopic.id)
    : false;
  const pathIndex = selectedTopic
    ? pathTopicIds.indexOf(selectedTopic.id)
    : -1;
  const previousPathTopic =
    pathIndex > 0 ? getCourseTopic(pathTopicIds[pathIndex - 1]) : null;
  const nextPathTopic =
    pathIndex >= 0 && pathIndex + 1 < pathTopicIds.length
      ? getCourseTopic(pathTopicIds[pathIndex + 1])
      : null;

  function selectTopic(topic: CourseTopic) {
    setSelectedTopicId(topic.id);
    setQuestion("");
    setError(null);
  }

  async function sendTutorMessage(
    tutorQuestion: string,
    displayQuestion = tutorQuestion,
  ) {
    if (!selectedTopic || isSending) return;
    setIsSending(true);
    setError(null);
    setQuestion("");

    try {
      const response = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: selectedTopic.id,
          question: tutorQuestion,
          history: messages.slice(-6),
        }),
      });

      const payload: unknown = await response.json();
      if (!isTutorPayload(payload)) {
        throw new Error("The tutor returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(
          typeof payload.error === "string"
            ? payload.error
            : `The tutor request failed (${response.status}).`,
        );
      }
      if (typeof payload.answer !== "string" || !payload.answer.trim()) {
        throw new Error("The tutor returned an empty answer. Please try again.");
      }

      const answer = payload.answer.trim();
      setMessagesByTopic((current) => ({
        ...current,
        [selectedTopic.id]: [
          ...(current[selectedTopic.id] ?? []),
          { role: "user", content: displayQuestion },
          { role: "assistant", content: answer },
        ],
      }));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The tutor request failed. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  }

  async function askTutor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTopic || isSending) return;

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      setError("Type a question first.");
      return;
    }

    await sendTutorMessage(trimmedQuestion);
  }

  function startGuidedLesson() {
    if (!selectedTopic || isSending) return;

    const tutorQuestion = [
      `Teach me "${selectedTopic.title}" as if I have never written code. Be friendly and encouraging.`,
      "Use everyday language and explain any coding word simply. Keep the whole lesson under 130 words and use these five brief sections:",
      "1. Simple meaning: explain the idea in one sentence. Use an everyday comparison only if it helps.",
      "2. Example: show the smallest useful Python example (no more than 4 lines). Prefer the course example if it is short.",
      "3. Each line: explain it in one short sentence. Explain unfamiliar symbols only when needed.",
      "4. Output: show the expected result and explain it in one sentence. Do not claim you ran the code.",
      "5. Your turn: ask one easy question and do not show its answer.",
      "Skip long introductions, repeated points, and technical words the learner does not need.",
    ].join("\n");

    void sendTutorMessage(
      tutorQuestion,
      `Teach me ${selectedTopic.title} step by step`,
    );
  }

  return (
    <section className="course-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">
            {learningPath ? "YOUR PERSONALIZED LESSONS" : "PYTHON COURSE CATALOG"}
          </span>
          <h1>{learningPath ? "Learn one idea at a time." : "Explore the Python course."}</h1>
          <p>
            {learningPath
              ? "Choose a lesson in your path, then get a short, simple explanation with a small example."
              : "Browse Python topics by stage and goal, then ask the tutor for a short, clear explanation."}
          </p>
        </div>
        <div className="course-total">
          <strong>{totalTopics}</strong>
          <span>TOPICS</span>
        </div>
      </header>

      {learningPath && (
        <div className="course-path-navigation panel">
          <div>
            <span className="eyebrow">YOUR COURSE PATH</span>
            <strong>
              Lesson {Math.max(pathIndex + 1, 1)} of {pathTopicIds.length}
            </strong>
          </div>
          <div className="course-path-navigation-actions">
            <button
              className="button button-soft"
              type="button"
              disabled={!previousPathTopic || isSending}
              onClick={() => previousPathTopic && selectTopic(previousPathTopic)}
            >
              ← Previous
            </button>
            <button
              className="button button-soft"
              type="button"
              disabled={!nextPathTopic || isSending}
              onClick={() => nextPathTopic && selectTopic(nextPathTopic)}
            >
              Next lesson →
            </button>
          </div>
        </div>
      )}

      {!learningPath && (
        <div className="course-filters panel">
          <label>
            <span>Search topics</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setQuestion("");
                setError(null);
              }}
              placeholder="Try “functions” or “files”"
              disabled={isSending}
            />
          </label>
          <label>
            <span>Learning stage</span>
            <select
              value={stageFilter}
              onChange={(event) => {
                setStageFilter(getStageFilter(event.target.value));
                setQuestion("");
                setError(null);
              }}
              disabled={isSending}
            >
              <option value="all">All stages</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </label>
          <label>
            <span>Course track</span>
            <select
              value={trackFilter}
              onChange={(event) => {
                setTrackFilter(getTrackFilter(event.target.value));
                setQuestion("");
                setError(null);
              }}
              disabled={isSending}
            >
              <option value="all">All tracks</option>
              {courseTracks.map((track) => (
                <option value={track.id} key={track.id}>
                  {track.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="course-layout">
        <aside className="panel course-catalog" aria-label="Python course topics">
          <div className="course-catalog-heading">
            <div>
              <span className="eyebrow">COURSE CATALOG</span>
              <h2>{visibleTopics.length} topics</h2>
            </div>
            <span aria-hidden="true">⌄</span>
          </div>
          {visibleTopics.length === 0 ? (
            <p className="course-empty">No topics match those filters.</p>
          ) : learningPath ? (
            <section className="course-module">
              <h3>Your 8 lesson path</h3>
              <p>Follow these lessons in order. You can revisit earlier topics anytime.</p>
              <div className="course-topic-buttons">
                {visibleTopics.map((topic, index) => (
                  <button
                    type="button"
                    className={`course-topic-button ${selectedTopic?.id === topic.id ? "selected" : ""}`}
                    key={topic.id}
                    onClick={() => selectTopic(topic)}
                    aria-current={selectedTopic?.id === topic.id ? "true" : undefined}
                    disabled={isSending}
                  >
                    <span>{String(index + 1).padStart(2, "0")} · {topic.title}</span>
                    <small>
                      {completedTopicIds.includes(topic.id) ? "Done" : topic.stage}
                    </small>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            filteredModules.map((module) => (
              <section className="course-module" key={module.id}>
                <h3>{module.title}</h3>
                <p>{module.summary}</p>
                <div className="course-topic-buttons">
                  {module.topics.map((topic) => (
                    <button
                      type="button"
                      className={`course-topic-button ${selectedTopic?.id === topic.id ? "selected" : ""}`}
                      key={topic.id}
                      onClick={() => selectTopic(topic)}
                      aria-current={selectedTopic?.id === topic.id ? "true" : undefined}
                      disabled={isSending}
                    >
                      <span>{topic.title}</span>
                      <small>{topic.stage}</small>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </aside>

        <div className="course-content">
          {selectedTopic ? (
            <article className="panel course-topic-detail">
              <div className="course-topic-meta">
                <span>{selectedTopic.stage}</span>
                <span>{selectedTrack?.label ?? "Python"}</span>
              </div>
              <h2>{selectedTopic.title}</h2>
              <p>{selectedTopic.summary}</p>
              {learningPath && pathReasons[selectedTopic.id] && (
                <p className="course-path-reason">
                  Why this lesson is in your path: {pathReasons[selectedTopic.id]}
                </p>
              )}
              <h3>After this topic, you should be able to:</h3>
              <ul>
                {selectedTopic.goals.map((goal) => (
                  <li key={goal}>{goal}</li>
                ))}
              </ul>
              {selectedTopic.example && !selectedCycle && (
                <div className="course-example">
                  <div className="course-example-heading">
                    <span>WORKED EXAMPLE</span>
                    <span>Ask the tutor to explain each line</span>
                  </div>
                  <pre>
                    <code>{selectedTopic.example}</code>
                  </pre>
                </div>
              )}
              {selectedCycle ? (
                <TopicLearningCycle
                  key={selectedCycle.topicId}
                  cycle={selectedCycle}
                  onComplete={
                    isPathTopic && onMarkTopicComplete
                      ? () => onMarkTopicComplete(selectedCycle.topicId)
                      : undefined
                  }
                />
              ) : (
                <div className="course-guided-lesson">
                  <div>
                    <span className="eyebrow">GUIDED LEARNING</span>
                    <p>
                      No coding experience needed. Get a friendly, short
                      explanation, a tiny example, and one quick question.
                    </p>
                  </div>
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={isSending}
                    onClick={startGuidedLesson}
                  >
                    {isSending ? "Preparing your lesson…" : "Teach me this topic"}
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              )}
              {selectedTopic &&
                isPathTopic &&
                onMarkTopicComplete &&
                !selectedCycle && (
                <div className="course-path-completion">
                  <span>
                    {isTopicComplete
                      ? "This topic is complete in your learning path."
                      : "Finished the lesson and ready to move on?"}
                  </span>
                  <div className="course-path-actions">
                    <button
                      className="button button-primary"
                      type="button"
                      disabled={isTopicComplete}
                      onClick={() => onMarkTopicComplete(selectedTopic.id)}
                    >
                      {isTopicComplete ? "Completed ✓" : "Mark topic complete"}
                    </button>
                    {learningPath && (
                      <button
                        className="button button-soft"
                        type="button"
                        disabled={!nextPathTopic || isSending}
                        onClick={() => nextPathTopic && selectTopic(nextPathTopic)}
                      >
                        {nextPathTopic ? "Next lesson →" : "Path complete"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          ) : (
            <article className="panel course-topic-detail course-no-topic">
              <h2>No topic selected</h2>
              <p>Change your search or filters to see Python topics.</p>
            </article>
          )}

          <section className="panel course-tutor" aria-labelledby="course-tutor-title">
            <div className="course-tutor-header">
              <div className="course-tutor-icon" aria-hidden="true">AI</div>
              <div>
                <span className="eyebrow">REAL AI TUTOR</span>
                <h2 id="course-tutor-title">Ask about this topic</h2>
              </div>
            </div>
            <p className="course-tutor-note">
              The tutor explains Python for people new to coding, using everyday
              words and small examples. Your topic and question are sent to Google.
              Free-tier prompts may be used to improve Google products; don&apos;t
              include passwords or private information.
            </p>
            <div className="course-chat" aria-live="polite">
              {messages.length === 0 ? (
                <p className="course-chat-empty">
                  Ask about this topic, even if you have never written code before.
                </p>
              ) : (
                messages.map((message, index) => (
                  <div
                    className={`course-chat-message ${message.role}`}
                    key={`${message.role}-${index}`}
                  >
                    <b>{message.role === "user" ? "You" : "Tutor"}</b>
                    <p>{message.content}</p>
                  </div>
                ))
              )}
              {isSending && (
                <p className="course-loading" role="status">
                  Tutor is thinking…
                </p>
              )}
            </div>
            {error && (
              <p className="course-error" role="alert">
                {error}
              </p>
            )}
            <form className="course-tutor-form" onSubmit={askTutor}>
              <label htmlFor="course-tutor-question">Your question or answer</label>
              <textarea
                id="course-tutor-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={1200}
                rows={3}
                placeholder="Ask a question or answer the tutor's check question."
                disabled={isSending || !selectedTopic}
              />
              <div className="course-tutor-footer">
                <small>{question.length}/1200 characters</small>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={isSending || !selectedTopic || !question.trim()}
                >
                  {isSending ? "Waiting for tutor…" : "Send to tutor"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </section>
  );
}
