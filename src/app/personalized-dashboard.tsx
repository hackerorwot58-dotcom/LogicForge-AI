"use client";

import { courseTracks, getCourseTopic } from "@/lib/curriculum";
import type { SavedLearningPlan } from "@/lib/learner-plan";

type Props = {
  plan: SavedLearningPlan;
  onContinue: (topicId: string) => void;
  onOpenCourse: () => void;
  onEditProfile: () => void;
};

export default function PersonalizedDashboard({
  plan,
  onContinue,
  onOpenCourse,
  onEditProfile,
}: Props) {
  const completed = new Set(plan.completedTopicIds);
  const nextStep =
    plan.path.steps.find((step) => !completed.has(step.topicId)) ??
    plan.path.steps[0];
  const nextTopic = getCourseTopic(nextStep.topicId);
  const completedCount = plan.path.steps.filter((step) =>
    completed.has(step.topicId),
  ).length;
  const progress = Math.round(
    (completedCount / plan.path.steps.length) * 100,
  );
  const trackName =
    courseTracks.find((track) => track.id === plan.profile.goal)?.label ??
    "Python";
  const displayName = plan.profile.nickname.trim() || "Learner";

  return (
    <section className="redesigned-dashboard">
      <header className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">YOUR LEARNING WORKSPACE</span>
          <h1>Welcome back, {displayName}.</h1>
          <p>Your next step is ready. Keep your pace steady and your progress yours.</p>
        </div>
        <button className="dashboard-profile-button" onClick={onEditProfile}>
          <span className="dashboard-avatar">{displayName.charAt(0).toUpperCase()}</span>
          <span>Learning profile</span>
          <span aria-hidden="true">⌄</span>
        </button>
      </header>

      <section className="dashboard-path-hero">
        <div className="dashboard-path-copy">
          <div className="dashboard-path-label"><span /> YOUR AI-GENERATED PATH · {trackName.toUpperCase()}</div>
          <h2>{plan.path.title}</h2>
          <p>{plan.path.summary}</p>
          <div className="dashboard-path-meta">
            <span>{plan.profile.experience} level</span>
            <span>{plan.profile.weeklyHours} hrs / week</span>
            <span>{plan.path.steps.length} focused lessons</span>
          </div>
          <button
            className="dashboard-continue-button"
            onClick={() => onContinue(nextStep.topicId)}
          >
            {completedCount === 0 ? "Start learning" : completedCount === plan.path.steps.length ? "Review your path" : "Continue learning"}
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="dashboard-path-art" aria-hidden="true">
          <div className="path-art-grid" />
          <div className="path-art-orbit" />
          <div className="path-art-core"><span>PY</span></div>
          <div className="path-art-chip path-chip-top">build skills <span>↗</span></div>
          <div className="path-art-chip path-chip-bottom"><i /> {completedCount} / {plan.path.steps.length} steps</div>
          <span className="path-art-star star-one">✦</span>
          <span className="path-art-star star-two">✧</span>
        </div>
      </section>

      <div className="dashboard-stat-row">
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-icon">◎</span>
          <div><small>PATH PROGRESS</small><strong>{completedCount}<i> / {plan.path.steps.length}</i></strong></div>
          <div className="dashboard-progress-track"><span style={{ width: `${progress}%` }} /></div>
        </article>
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-icon blue">⌁</span>
          <div><small>YOUR FOCUS</small><strong>{trackName}</strong></div>
          <span className="dashboard-stat-caption">{plan.profile.learningStyle === "examples" ? "Examples first" : plan.profile.learningStyle === "projects" ? "Hands-on projects" : plan.profile.learningStyle === "practice" ? "Practice and quick checks" : "Step-by-step"}</span>
        </article>
        <article className="dashboard-stat-card">
          <span className="dashboard-stat-icon amber">↗</span>
          <div><small>UP NEXT</small><strong>{nextTopic?.stage ?? "Python"}</strong></div>
          <span className="dashboard-stat-caption">{nextTopic?.title ?? "Explore your course"}</span>
        </article>
      </div>

      <div className="dashboard-section-heading">
        <div>
          <span className="dashboard-eyebrow">ONE STEP AT A TIME</span>
          <h2>Your learning path</h2>
        </div>
        <button className="dashboard-text-button" onClick={onOpenCourse}>
          Explore all Python topics <span aria-hidden="true">→</span>
        </button>
      </div>

      <section className="dashboard-learning-layout">
        <article className="dashboard-next-card">
          <div className="dashboard-next-top">
            <span className="dashboard-next-icon">01</span>
            <span className="dashboard-next-status"><i /> READY WHEN YOU ARE</span>
          </div>
          <span className="dashboard-next-kicker">YOUR NEXT LESSON</span>
          <h3>{nextTopic?.title ?? "Choose a Python topic"}</h3>
          <p>{nextStep.reason}</p>
          <button onClick={() => onContinue(nextStep.topicId)}>
            Open this lesson <span aria-hidden="true">→</span>
          </button>
        </article>

        <article className="dashboard-steps-card">
          <div className="dashboard-steps-heading">
            <div><span className="dashboard-eyebrow">YOUR ROADMAP</span><h3>{completedCount} of {plan.path.steps.length} complete</h3></div>
            <span className="dashboard-step-count">{progress}%</span>
          </div>
          <div className="dashboard-step-list">
            {plan.path.steps.map((step, index) => {
              const topic = getCourseTopic(step.topicId);
              const isComplete = completed.has(step.topicId);
              const isNext = step.topicId === nextStep.topicId && completedCount < plan.path.steps.length;
              return (
                <button
                  type="button"
                  className={`dashboard-step-row ${isComplete ? "complete" : ""} ${isNext ? "current" : ""}`}
                  key={step.topicId}
                  onClick={() => onContinue(step.topicId)}
                >
                  <span className="dashboard-step-marker">
                    {isComplete ? "✓" : String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="dashboard-step-text">
                    <b>{topic?.title ?? "Course topic"}</b>
                    <small>{isComplete ? "Completed" : isNext ? "Up next" : topic?.stage ?? "Python"}</small>
                  </span>
                  <span className="dashboard-step-arrow" aria-hidden="true">→</span>
                </button>
              );
            })}
          </div>
        </article>
      </section>

      <footer className="dashboard-footer-note">
        <span aria-hidden="true">✦</span>
        Your plan is saved in this browser. You can edit your learning preferences at any time.
        <button onClick={onEditProfile}>Edit preferences</button>
      </footer>
    </section>
  );
}
