"use client";

import { useState, type FormEvent } from "react";
import {
  courseTracks,
  type CourseStage,
  type CourseTrack,
} from "@/lib/curriculum";
import {
  isPersonalizedLearningPath,
  learningStyles,
  studyTimeOptions,
  type LearnerProfile,
  type SavedLearningPlan,
  type StudyHours,
} from "@/lib/learner-plan";

type Props = {
  initialProfile?: LearnerProfile;
  storageError?: string | null;
  onCancel?: () => void;
  onGenerated: (plan: SavedLearningPlan) => void | Promise<void>;
};

type PathResponse = {
  path?: unknown;
  error?: unknown;
};

function isPathResponse(value: unknown): value is PathResponse {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function toExperience(value: string): CourseStage | "" {
  if (value === "Beginner" || value === "Intermediate" || value === "Advanced") {
    return value;
  }
  return "";
}

function toGoal(value: string): CourseTrack | "" {
  return courseTracks.find((track) => track.id === value)?.id ?? "";
}

function toStudyHours(value: string): StudyHours | "" {
  return studyTimeOptions.find((option) => String(option.hours) === value)?.hours ?? "";
}

function toLearningStyle(value: string): LearnerProfile["learningStyle"] | "" {
  return learningStyles.find((style) => style.id === value)?.id ?? "";
}

export default function LearnerOnboarding({
  initialProfile,
  storageError,
  onCancel,
  onGenerated,
}: Props) {
  const [nickname, setNickname] = useState(initialProfile?.nickname ?? "");
  const [experience, setExperience] = useState<CourseStage | "">(
    initialProfile?.experience ?? "",
  );
  const [goal, setGoal] = useState<CourseTrack | "">(
    initialProfile?.goal ?? "",
  );
  const [weeklyHours, setWeeklyHours] = useState<StudyHours | "">(
    initialProfile?.weeklyHours ?? "",
  );
  const [learningStyle, setLearningStyle] = useState<
    LearnerProfile["learningStyle"] | ""
  >(initialProfile?.learningStyle ?? "");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generatePath(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!experience || !goal || !weeklyHours || !learningStyle || isGenerating) {
      setError("Choose each learning preference to build your path.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    const profile: LearnerProfile = {
      nickname: nickname.trim(),
      experience,
      goal,
      weeklyHours,
      learningStyle,
    };

    try {
      const response = await fetch("/api/ai/learning-path", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            experience: profile.experience,
            goal: profile.goal,
            weeklyHours: profile.weeklyHours,
            learningStyle: profile.learningStyle,
          },
        }),
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The path service returned an unreadable response.");
      }

      if (!isPathResponse(payload)) {
        throw new Error("The path service returned an invalid response.");
      }
      if (!response.ok) {
        throw new Error(
          typeof payload.error === "string"
            ? payload.error
            : `Path generation failed (${response.status}).`,
        );
      }
      if (
        !isPersonalizedLearningPath(payload.path) ||
        payload.path.steps.length !== 8
      ) {
        throw new Error("The AI returned an invalid learning path. Please try again.");
      }

      await onGenerated({
        profile,
        path: payload.path,
        completedTopicIds: [],
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Path generation failed. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main className="onboarding-screen">
      <div className="onboarding-shell">
        <section className="onboarding-welcome">
          <div className="onboarding-brand">
            <span className="onboarding-logo">LF</span>
            <span>LOGICFORGE <b>AI</b></span>
          </div>
          <div className="onboarding-copy">
            <span className="onboarding-kicker">YOUR PYTHON JOURNEY, PERSONALIZED</span>
            <h1>Learn at your pace.<br /><em>Build real skills.</em></h1>
            <p>
              Tell us how you like to learn. Your AI planner will shape a clear
              path from the Python course topics around your goal.
            </p>
            <div className="onboarding-proof">
              <span className="onboarding-proof-icon">01</span>
              <div><b>A path made for you</b><small>Eight focused lessons, in a useful order.</small></div>
            </div>
            <div className="onboarding-proof">
              <span className="onboarding-proof-icon">02</span>
              <div><b>Progress you can follow</b><small>Pick up where you left off on your dashboard.</small></div>
            </div>
            <div className="onboarding-privacy">
              <span aria-hidden="true">◆</span>
              Your nickname stays on this device. Only learning preferences go to Google Gemini.
            </div>
          </div>
          <div className="onboarding-orbit orbit-a" aria-hidden="true" />
          <div className="onboarding-orbit orbit-b" aria-hidden="true" />
        </section>

        <section className="onboarding-form-side">
          <div className="onboarding-form-header">
            <div>
              <span className="onboarding-step-label">FIRST-TIME SETUP · ABOUT 1 MINUTE</span>
              <h2>Let&apos;s build your path</h2>
              <p>Choose what fits you now. You can change it later.</p>
            </div>
            {onCancel && (
              <button className="onboarding-cancel" type="button" onClick={onCancel}>
                Back to dashboard
              </button>
            )}
          </div>

          {storageError && <p className="onboarding-alert" role="alert">{storageError}</p>}

          <form className="learner-profile-form" onSubmit={generatePath}>
            <label className="profile-field profile-field-name">
              <span>What should we call you? <small>OPTIONAL</small></span>
              <input
                type="text"
                value={nickname}
                maxLength={40}
                autoComplete="nickname"
                placeholder="Your name or nickname"
                onChange={(event) => setNickname(event.target.value)}
              />
              <small>Saved only in this browser; never sent to the AI.</small>
            </label>

            <label className="profile-field">
              <span>Your Python experience</span>
              <select
                required
                value={experience}
                onChange={(event) => setExperience(toExperience(event.target.value))}
              >
                <option value="">Choose your current level</option>
                <option value="Beginner">New to Python</option>
                <option value="Intermediate">I know the basics</option>
                <option value="Advanced">I can build small programs</option>
              </select>
            </label>

            <label className="profile-field">
              <span>What do you want to learn?</span>
              <select
                required
                value={goal}
                onChange={(event) => setGoal(toGoal(event.target.value))}
              >
                <option value="">Choose a goal</option>
                {courseTracks.map((track) => (
                  <option value={track.id} key={track.id}>{track.label}</option>
                ))}
              </select>
            </label>

            <label className="profile-field">
              <span>Study time each week</span>
              <select
                required
                value={weeklyHours}
                onChange={(event) => setWeeklyHours(toStudyHours(event.target.value))}
              >
                <option value="">Choose your available time</option>
                {studyTimeOptions.map((option) => (
                  <option value={option.hours} key={option.hours}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="profile-field">
              <span>How do you learn best?</span>
              <select
                required
                value={learningStyle}
                onChange={(event) =>
                  setLearningStyle(toLearningStyle(event.target.value))
                }
              >
                <option value="">Choose a learning style</option>
                {learningStyles.map((style) => (
                  <option value={style.id} key={style.id}>{style.label}</option>
                ))}
              </select>
            </label>

            {error && <p className="onboarding-alert" role="alert">{error}</p>}

            <button
              className="onboarding-submit"
              type="submit"
              disabled={isGenerating}
            >
              {isGenerating ? (
                <><span className="onboarding-spinner" /> Creating your learning path…</>
              ) : (
                <>Generate my learning path <span aria-hidden="true">→</span></>
              )}
            </button>
            <p className="onboarding-footnote">
              AI-generated plans can be imperfect. Your path uses lessons from this course;
              you can change your answers and generate another one any time. Google may use
              free-tier prompts to improve its products, so do not include private information.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
