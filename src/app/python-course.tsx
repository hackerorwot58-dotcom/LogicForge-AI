"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  courseTracks,
  pythonModules,
  type CourseStage,
  type CourseTrack,
  type CourseTopic,
} from "@/lib/curriculum";

type TutorMessage = {
  role: "user" | "assistant";
  content: string;
};

type TutorPayload = {
  answer?: unknown;
  error?: unknown;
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

export default function PythonCourse() {
  const [query, setQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<TrackFilter>("all");
  const [stageFilter, setStageFilter] = useState<FilterValue>("all");
  const [selectedTopicId, setSelectedTopicId] = useState(
    pythonModules[0]?.topics[0]?.id ?? "",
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
          const matchesStage =
            stageFilter === "all" || topic.stage === stageFilter;
          const matchesSearch =
            !normalizedQuery ||
            module.title.toLowerCase().includes(normalizedQuery) ||
            topic.title.toLowerCase().includes(normalizedQuery) ||
            topic.summary.toLowerCase().includes(normalizedQuery);
          return matchesStage && matchesSearch;
        });
        return { ...module, topics };
      })
      .filter((module) => module.topics.length > 0);
  }, [query, stageFilter, trackFilter]);

  const visibleTopics = filteredModules.flatMap((module) => module.topics);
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
  const messages = selectedTopic
    ? messagesByTopic[selectedTopic.id] ?? []
    : [];

  function selectTopic(topic: CourseTopic) {
    setSelectedTopicId(topic.id);
    setQuestion("");
    setError(null);
  }

  async function askTutor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTopic || isSending) return;

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      setError("Type a question first.");
      return;
    }

    setIsSending(true);
    setError(null);
    setQuestion("");

    try {
      const response = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: selectedTopic.id,
          question: trimmedQuestion,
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
          { role: "user", content: trimmedQuestion },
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

  return (
    <section className="course-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">PYTHON LEARNING PATH</span>
          <h1>Learn Python step by step.</h1>
          <p>
            Start with the basics, move to advanced Python, then explore
            practical tracks. Pick a topic and ask the AI tutor for help.
          </p>
        </div>
        <div className="course-total">
          <strong>{totalTopics}</strong>
          <span>TOPICS</span>
        </div>
      </header>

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

      <div className="course-layout">
        <aside className="panel course-catalog" aria-label="Python course topics">
          <div className="course-catalog-heading">
            <div>
              <span className="eyebrow">COURSE CATALOG</span>
              <h2>{visibleTopics.length} topics</h2>
            </div>
            <span aria-hidden="true">⌄</span>
          </div>
          {filteredModules.length === 0 ? (
            <p className="course-empty">No topics match those filters.</p>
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
              <h3>After this topic, you should be able to:</h3>
              <ul>
                {selectedTopic.goals.map((goal) => (
                  <li key={goal}>{goal}</li>
                ))}
              </ul>
              {selectedTopic.example && (
                <div className="course-example">
                  <div className="course-example-heading">
                    <span>SMALL EXAMPLE</span>
                    <span>Read-only · not executed</span>
                  </div>
                  <pre>
                    <code>{selectedTopic.example}</code>
                  </pre>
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
              The tutor uses the OpenAI API and this topic&apos;s learning goals.
              Your question is sent to OpenAI. Don&apos;t include passwords or
              private information.
            </p>
            <div className="course-chat" aria-live="polite">
              {messages.length === 0 ? (
                <p className="course-chat-empty">
                  Ask for a simple explanation, an example, or a hint.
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
              <label htmlFor="course-tutor-question">Your question</label>
              <textarea
                id="course-tutor-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={1200}
                rows={3}
                placeholder="What would you like to understand?"
                disabled={isSending || !selectedTopic}
              />
              <div className="course-tutor-footer">
                <small>{question.length}/1200 characters</small>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={isSending || !selectedTopic || !question.trim()}
                >
                  {isSending ? "Waiting for tutor…" : "Ask tutor"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </section>
  );
}
