"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getNextPracticePosition,
  getLearningState,
  isPracticeAnswerCorrect,
  isLevelComplete,
  isLevelUnlocked,
  practiceQuestionSets,
  traceFrames,
  type LearningStore,
  type Level,
} from "@/lib/learning";
import GitHubWorkspace from "./github-workspace";
import PythonCourse from "./python-course";
import {
  activateBackendLearningLevel,
  connectLearningBackend,
  recordBackendEvidence,
  updateLearningStore,
  useLearningStore,
} from "@/lib/learning-store";

type Screen =
  | "Dashboard"
  | "Learn"
  | "Python Course"
  | "Logic Builder"
  | "Code Laboratory"
  | "Practice"
  | "GitHub"
  | "Recall & Consistency"
  | "My Progress"
  | "Level Selection";
type LabTab = "Visualizer" | "Code Explainer" | "AI Debugger";
type Notice = { kind: "success" | "error"; text: string };

const navigation: { name: Screen; icon: string }[] = [
  { name: "Dashboard", icon: "⌂" },
  { name: "Learn", icon: "◉" },
  { name: "Python Course", icon: "⌘" },
  { name: "Logic Builder", icon: "⌘" },
  { name: "Code Laboratory", icon: "⌁" },
  { name: "Practice", icon: "✳" },
  { name: "GitHub", icon: "⑂" },
  { name: "Recall & Consistency", icon: "↻" },
  { name: "My Progress", icon: "▥" },
  { name: "Level Selection", icon: "◇" },
];

const codeLines = [
  "x = 5",
  "for i in range(3):",
  "    x = x + 2",
  "    print(x)",
];

const recallQuestions = [
  { question: "What value does x start with?", answer: "5", options: ["3", "5", "7"] },
  { question: "How many times does range(3) repeat?", answer: "3", options: ["2", "3", "5"] },
  { question: "What is printed on the final iteration?", answer: "11", options: ["9", "10", "11"] },
];

const stateLabels: Record<string, string> = {
  "not studied": "Not studied",
  studied: "Studied",
  understood: "Understood",
  retained: "Retained",
  "needs revision": "Needs revision",
};

function getPreviewLevel(store: LearningStore, screen: Screen, preview: Level | null) {
  return screen === "Level Selection" && preview ? preview : store.activeLevel;
}

export default function Home() {
  const { store, storageError, backendStatus, backendError } = useLearningStore();
  const [screen, setScreen] = useState<Screen>("Dashboard");
  const [previewLevel, setPreviewLevel] = useState<Level | null>(null);
  const [labTab, setLabTab] = useState<LabTab>("Visualizer");
  const [traceIndex, setTraceIndex] = useState(0);
  const [prediction, setPrediction] = useState("");
  const [predictionChecked, setPredictionChecked] = useState(false);
  const [practiceSetIndex, setPracticeSetIndex] = useState(0);
  const [practiceQuestionIndex, setPracticeQuestionIndex] = useState(0);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [practiceFeedback, setPracticeFeedback] = useState<boolean | null>(null);
  const [practiceFinished, setPracticeFinished] = useState(false);
  const [applicationText, setApplicationText] = useState("");
  const [applicationChecked, setApplicationChecked] = useState(false);
  const [recallAnswers, setRecallAnswers] = useState<string[]>(["", "", ""]);
  const [recallSubmitted, setRecallSubmitted] = useState(false);
  const [explanationCode, setExplanationCode] = useState(codeLines.join("\n"));
  const [levelTwoAnswer, setLevelTwoAnswer] = useState("");
  const [levelTwoAssessmentAnswer, setLevelTwoAssessmentAnswer] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const currentLevel = getPreviewLevel(store, screen, previewLevel);
  const progress = store.progress;
  const learningState = getLearningState(progress);
  const frame = traceFrames[traceIndex];
  const currentPracticeSet = practiceQuestionSets[practiceSetIndex];
  const currentPracticeQuestion =
    currentPracticeSet.questions[practiceQuestionIndex];
  const totalPracticeQuestions = practiceQuestionSets.reduce(
    (total, set) => total + set.questions.length,
    0,
  );
  const completedActivities = [
    progress.studied,
    progress.correctPredictions > 0,
    progress.successfulApplications > 0 || (progress.successfulExplanations ?? 0) > 0,
    progress.successfulRecall,
  ].filter(Boolean).length;

  useEffect(() => {
    void connectLearningBackend();
  }, []);

  useEffect(() => {
    const githubStatus = new URLSearchParams(window.location.search).get(
      "github",
    );
    if (!githubStatus) return;

    const githubNotices: Record<string, Notice> = {
      connected: {
        kind: "success",
        text: "GitHub account connected successfully.",
      },
      cancelled: {
        kind: "error",
        text: "GitHub sign-in was cancelled.",
      },
      not_configured: {
        kind: "error",
        text: "GitHub sign-in is not configured yet. Public repository browsing is still available.",
      },
      oauth_failed: {
        kind: "error",
        text: "GitHub sign-in could not be completed. Check the OAuth app settings and try again.",
      },
    };
    const timer = window.setTimeout(() => {
      setScreen("GitHub");
      setNotice(
        githubNotices[githubStatus] ?? {
          kind: "error",
          text: "GitHub sign-in could not be completed.",
        },
      );
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const levelTwoUnlocked = isLevelUnlocked(2, progress);
  const traceDescription = useMemo(
    () =>
      traceIndex === traceFrames.length - 1
        ? "The loop has no next iteration. x stays at 11."
        : frame.label,
    [frame.label, traceIndex],
  );

  const advancePracticeQuestion = useCallback(() => {
    const nextPosition = getNextPracticePosition(
      practiceSetIndex,
      practiceQuestionIndex,
    );
    if (!nextPosition) {
      setPracticeFeedback(null);
      setPracticeFinished(true);
      return;
    }

    setPracticeSetIndex(nextPosition.setIndex);
    setPracticeQuestionIndex(nextPosition.questionIndex);
    setPracticeAnswer("");
    setPracticeFeedback(null);
  }, [practiceQuestionIndex, practiceSetIndex]);

  useEffect(() => {
    if (
      screen !== "Practice" ||
      store.activeLevel === 2 ||
      practiceFeedback === null
    ) {
      return;
    }
    const timer = window.setTimeout(advancePracticeQuestion, 2500);
    return () => window.clearTimeout(timer);
  }, [
    advancePracticeQuestion,
    practiceFeedback,
    screen,
    store.activeLevel,
  ]);

  function updateProgress(change: (current: LearningStore) => LearningStore) {
    updateLearningStore(change);
  }

  function startPracticeSet(setIndex: number) {
    setPracticeSetIndex(setIndex);
    setPracticeQuestionIndex(0);
    setPracticeAnswer("");
    setPracticeFeedback(null);
    setPracticeFinished(false);
  }

  function submitPracticeAnswer() {
    if (!practiceAnswer) {
      setNotice({ kind: "error", text: "Choose an answer before continuing." });
      return;
    }

    const correct = isPracticeAnswerCorrect(
      currentPracticeQuestion,
      practiceAnswer,
    );
    const evidenceKind =
      currentPracticeQuestion.kind === "prediction"
        ? "prediction"
        : currentPracticeQuestion.kind === "debugging"
          ? "explanation"
          : "application";
    setPracticeFeedback(correct);
    if (correct) {
      updateProgress((current) => ({
        ...current,
        progress: {
          ...current.progress,
          correctPredictions:
            current.progress.correctPredictions +
            Number(evidenceKind === "prediction"),
          successfulApplications:
            current.progress.successfulApplications +
            Number(evidenceKind === "application"),
          successfulExplanations:
            (current.progress.successfulExplanations ?? 0) +
            Number(evidenceKind === "explanation"),
          needsRevision: false,
        },
      }));
    }

    const updatedProgress = correct
      ? {
          ...progress,
          correctPredictions:
            progress.correctPredictions + Number(evidenceKind === "prediction"),
          successfulApplications:
            progress.successfulApplications +
            Number(evidenceKind === "application"),
          successfulExplanations:
            (progress.successfulExplanations ?? 0) +
            Number(evidenceKind === "explanation"),
          needsRevision: false,
        }
      : progress;
    void recordBackendEvidence({ kind: evidenceKind, correct }).then(() =>
      correct ? recordLevelOneAssessmentIfReady(updatedProgress) : false,
    );
  }

  function recordLevelOneAssessmentIfReady(
    evidence: LearningStore["progress"],
  ) {
    if (
      evidence.studied &&
      evidence.correctPredictions > 0 &&
      (evidence.successfulApplications > 0 ||
        (evidence.successfulExplanations ?? 0) > 0) &&
      evidence.successfulRecall &&
      evidence.levelOneAssessment &&
      evidence.levelOneCompleted !== true
    ) {
      return recordBackendEvidence({
        kind: "level_assessment",
        level: 1,
        correct: true,
      });
    }
    return Promise.resolve(false);
  }

  function openScreen(nextScreen: Screen) {
    setPreviewLevel(null);
    setScreen(nextScreen);
    setNotice(null);
  }

  function checkPrediction() {
    if (!prediction) {
      setNotice({ kind: "error", text: "Choose an answer before checking your prediction." });
      return;
    }
    const correct = prediction === "11";
    setPredictionChecked(true);
    updateProgress((current) => ({
      ...current,
      progress: {
        ...current.progress,
        correctPredictions: correct
          ? current.progress.correctPredictions + 1
          : current.progress.correctPredictions,
        needsRevision: correct ? false : current.progress.needsRevision,
      },
    }));
    const updatedProgress = {
      ...progress,
      correctPredictions: correct
        ? progress.correctPredictions + 1
        : progress.correctPredictions,
      needsRevision: correct ? false : progress.needsRevision,
    };
    void recordBackendEvidence({ kind: "prediction", correct }).then(() =>
      recordLevelOneAssessmentIfReady(updatedProgress),
    );
    setNotice({
      kind: correct ? "success" : "error",
      text: correct
        ? "Nice prediction. You reasoned through the loop before seeing the trace."
        : "Not quite. Follow how x changes on each pass, then try another activity.",
    });
  }

  function markStudied() {
    updateProgress((current) => ({
      ...current,
      progress: { ...current.progress, studied: true },
    }));
    void recordBackendEvidence({ kind: "lesson_studied" }).then(() =>
      recordLevelOneAssessmentIfReady({ ...progress, studied: true }),
    );
    setNotice({ kind: "success", text: "Loop lesson marked studied. Lesson completion alone is not mastery." });
  }

  function checkApplication() {
    const answer = applicationText.trim().toLowerCase();
    const correct = answer === "13" || answer.includes("add 2") || answer.includes("increase by 2");
    setApplicationChecked(true);
    if (correct) {
      updateProgress((current) => ({
        ...current,
        progress: {
          ...current.progress,
          successfulApplications: current.progress.successfulApplications + 1,
          needsRevision: false,
        },
      }));
      setNotice({ kind: "success", text: "Good reasoning. Your application evidence is recorded." });
    } else {
      setNotice({ kind: "error", text: "Hint: track x separately from i. Each pass adds 2 to x." });
    }
    const updatedProgress = correct
      ? {
          ...progress,
          successfulApplications: progress.successfulApplications + 1,
          needsRevision: false,
        }
      : progress;
    void recordBackendEvidence({ kind: "application", correct }).then(() =>
      recordLevelOneAssessmentIfReady(updatedProgress),
    );
  }

  function submitRecall() {
    const score = recallAnswers.reduce(
      (total, answer, index) => total + Number(answer === recallQuestions[index].answer),
      0,
    );
    const passed = score === recallQuestions.length;
    setRecallSubmitted(true);
    updateProgress((current) => ({
      ...current,
      progress: {
        ...current.progress,
        recallAttempts: current.progress.recallAttempts + 1,
        successfulRecall: passed,
        needsRevision: passed ? false : true,
        levelOneAssessment: passed ? true : current.progress.levelOneAssessment,
      },
    }));
    const updatedProgress = {
      ...progress,
      successfulRecall: passed,
      needsRevision: !passed,
      levelOneAssessment: passed || progress.levelOneAssessment,
    };
    void recordBackendEvidence({ kind: "recall", correct: passed }).then(() =>
      recordLevelOneAssessmentIfReady(updatedProgress),
    );
    setNotice({
      kind: passed ? "success" : "error",
      text: passed
        ? "3/3 correct. Delayed recall evidence recorded; the loop is now retained."
        : `You got ${score}/3. Revision is recommended. Review the loop and try recall again.`,
    });
  }

  function renderLevelTwoPractice() {
    const challengeComplete = progress.levelTwoChallenge;
    const assessmentComplete = progress.levelTwoAssessment;

    return (
      <>
        {renderHeader("Hacker World challenge.", "Think like a debugger: track state, then verify the pattern.")}
        <div className="practice-layout">
          <section className="panel practice-card">
            <div className="practice-card-head"><span className="pill pill-green">HACKER WORLD · REQUIRED ACTIVITY</span><span className="points-label">DETERMINISTIC REASONING</span></div>
            <h2>{challengeComplete ? "Challenge complete. Now assess." : "Track the changing value."}</h2>
            <p>Starting at 2, this loop adds 3 on each of four turns. What is the final value of <code>total</code>?</p>
            <div className="practice-code"><span className="line-no">1</span>total = 2<br /><span className="line-no">2</span>for i in range(4):<br /><span className="line-no">3</span>　 total = total + 3</div>
            {!challengeComplete ? <><div className="level-two-answer"><label htmlFor="level-two-answer">FINAL VALUE OF TOTAL</label><input id="level-two-answer" inputMode="numeric" placeholder="Your answer" value={levelTwoAnswer} onChange={(event) => setLevelTwoAnswer(event.target.value)} /></div><button className="button button-primary" onClick={() => { const correct = levelTwoAnswer.trim() === "14"; if (correct) { updateProgress((current) => ({ ...current, progress: { ...current.progress, levelTwoChallenge: true } })); setNotice({ kind: "success", text: "Correct. Hacker World challenge evidence recorded." }); } else { setNotice({ kind: "error", text: "Hint: begin at 2 and add 3 four separate times." }); } void recordBackendEvidence({ kind: "level_challenge", level: 2, correct }); }}>Check challenge <span>→</span></button></> : <div className="level-assessment"><span className="eyebrow">LEVEL 2 ASSESSMENT · SEPARATE CHECK</span><h3>How many times does the loop body run?</h3><div className="assessment-choices">{["3", "4", "5"].map((choice) => <button key={choice} className={`choice-button ${levelTwoAssessmentAnswer === choice ? "selected" : ""}`} onClick={() => setLevelTwoAssessmentAnswer(choice)}>{choice}</button>)}</div><button className="button button-dark" onClick={() => { const correct = levelTwoAssessmentAnswer === "4"; if (correct) { updateProgress((current) => ({ ...current, progress: { ...current.progress, levelTwoAssessment: true } })); setNotice({ kind: "success", text: "Assessment passed. Developer World is now unlocked." }); } else { setNotice({ kind: "error", text: "Hint: range(4) produces four loop turns: 0, 1, 2, and 3." }); } void recordBackendEvidence({ kind: "level_assessment", level: 2, correct }); }}>{assessmentComplete ? "Assessment passed ✓" : "Submit assessment"} <span>→</span></button></div>}
            {assessmentComplete && <div className="recall-result success-result"><b>Hacker World complete · Developer World unlocked</b><p>You completed a challenge and a separate assessment—not just a level-selection button.</p><button className="text-button" onClick={() => openScreen("Level Selection")}>Explore worlds <span>→</span></button></div>}
          </section>
          <aside className="practice-side"><div className="panel practice-side-card"><div className="side-icon">⌘</div><div className="eyebrow">TRACE THE STATE</div><h3>One update at a time.</h3><p>Four turns means four additions: 2 → 5 → 8 → 11 → 14. The loop index starts at 0, but the body runs four times.</p><button className="button button-dark" onClick={() => { openScreen("Code Laboratory"); setLabTab("Visualizer"); }}>Review loop tracer <span>→</span></button></div><div className="kind-feedback"><span>ⓘ</span><p><b>Level unlock rule</b><br />Developer World requires both this challenge and a correct assessment.</p></div></aside>
        </div>
      </>
    );
  }

  function activateLevel(level: Level) {
    if (!isLevelUnlocked(level, progress)) {
      setNotice({
        kind: "error",
        text: `Level ${level} is locked. Complete the required activities and assessment first.`,
      });
      return;
    }
    updateProgress((current) => ({ ...current, activeLevel: level }));
    void activateBackendLearningLevel(level);
    setPreviewLevel(null);
    setScreen("Dashboard");
    setNotice({ kind: "success", text: `Level ${level} is now active across your workspace.` });
  }

  function renderHeader(title: string, subtitle: string) {
    return (
      <div className="page-heading">
        <div>
          <div className="eyebrow">{currentLevel === 1 ? "STARTER WORLD" : currentLevel === 2 ? "HACKER WORLD" : "DEVELOPER WORLD"} <span className="eyebrow-dot" /></div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <button className="level-chip" onClick={() => openScreen("Level Selection")} aria-label="Open level selection">
          <span className="level-chip-icon">✦</span>
          <span><small>YOUR WORLD</small><strong>Level {store.activeLevel}</strong></span>
          <span className="chevron">⌄</span>
        </button>
      </div>
    );
  }

  function renderDashboard() {
    return (
      <>
        {renderHeader("Good morning, Alex!", "Ready to turn a little logic into a big breakthrough?")}
        <section className="welcome-hero">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="sparkle">✳</span> YOUR NEXT LOGIC QUEST</div>
            <h2>Loops are just<br />repeated <em>possibilities.</em></h2>
            <p>Trace a tiny Python loop, predict what it prints, and prove what you understand.</p>
            <button className="button button-dark" onClick={() => openScreen("Learn")}>Continue learning <span>→</span></button>
            <div className="hero-proof"><span className="avatar-stack"><i>J</i><i>M</i><i>A</i></span><span>Small steps. Real understanding.</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="planet"><span>⟲</span></div>
            <div className="art-card art-card-top"><b>for each idea</b><span>↻</span></div>
            <div className="art-card art-card-bottom"><span className="mini-bars"><i /><i /><i /></span><b>keep going</b><span className="art-check">✓</span></div>
            <span className="star star-a">✦</span><span className="star star-b">✳</span><span className="star star-c">✦</span>
          </div>
          <div className="hero-sticker">THINK<br />THEN CODE <span>↗</span></div>
        </section>

        <section className="metrics-grid" aria-label="Learning overview">
          <article className="metric-card">
            <div className="metric-top"><span className="metric-icon purple">◷</span><span className="metric-trend">YOUR JOURNEY</span></div>
            <strong>{completedActivities}<small> / 4</small></strong><p>learning milestones</p>
            <div className="progress-track"><span style={{ width: `${completedActivities * 25}%` }} /></div>
          </article>
          <article className="metric-card">
            <div className="metric-top"><span className="metric-icon orange">✳</span><span className="metric-trend">EVIDENCE BASED</span></div>
            <strong className="metric-state">{stateLabels[learningState]}</strong><p>loop understanding</p>
            <div className={`state-dot state-${learningState.replaceAll(" ", "-")}`}><i />{stateLabels[learningState]}</div>
          </article>
          <article className="metric-card">
            <div className="metric-top"><span className="metric-icon green">◇</span><span className="metric-trend">LEVEL STATUS</span></div>
            <strong>Level {store.activeLevel}<small> world</small></strong><p>{levelTwoUnlocked ? "Hacker World unlocked" : "Starter World is your launchpad"}</p>
            <button className="text-button" onClick={() => openScreen("Level Selection")}>Explore worlds <span>→</span></button>
          </article>
        </section>

        <div className="section-title-row"><div><div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div><h2>Your learning path</h2></div><button className="text-button" onClick={() => openScreen("My Progress")}>View progress <span>→</span></button></div>
        <section className="learning-grid">
          <article className="path-card featured-path">
            <div className="path-icon loop-icon">↻</div><div className="path-tag">PYTHON FUNDAMENTALS <span>• 8 MIN</span></div>
            <h3>Loops & repetition</h3><p>Make a computer repeat a set of instructions—and follow every change.</p>
            <div className="path-bottom"><div className="mini-progress"><span style={{ width: `${progress.studied ? 100 : 16}%` }} /></div><button className="round-arrow" aria-label="Open loops lesson" onClick={() => openScreen("Learn")}>↗</button></div>
          </article>
          <article className="path-card logic-path">
            <div className="path-icon logic-icon">⌘</div><div className="path-tag">THINK BEFORE YOU TYPE</div>
            <h3>Build the logic</h3><p>Map the inputs, the repeated steps, and the result.</p>
            <button className="path-link" onClick={() => openScreen("Logic Builder")}>Open logic builder <span>→</span></button>
          </article>
          <article className="path-card recall-path">
            <div className="path-icon recall-icon">↻</div><div className="path-tag">A LITTLE LATER</div>
            <h3>Make it stick</h3><p>Recall what you learned without looking at the answer.</p>
            <button className="path-link" onClick={() => openScreen("Recall & Consistency")}>Start recall <span>→</span></button>
          </article>
        </section>
        {renderDailyChallenge()}
      </>
    );
  }

  function renderDailyChallenge() {
    return (
      <section className="daily-card">
        <div className="daily-badge">TODAY’S<br />TINY WIN <span>✦</span></div>
        <div><div className="eyebrow">A 30-SECOND CHALLENGE</div><h3>What does this loop print last?</h3><p>Try a prediction before the visualizer shows you.</p></div>
        <button className="button button-dark" onClick={() => openScreen("Practice")}>Take the challenge <span>→</span></button>
        <div className="daily-decoration">?</div>
      </section>
    );
  }

  function renderLearn() {
    return (
      <>
        {renderHeader("A loop, one step at a time.", "Learn the idea, then show what you can do with it.")}
        <div className="content-grid learn-layout">
          <section className="panel lesson-panel">
            <div className="panel-topline"><span className="pill pill-purple">TUTOR · PYTHON</span><span className="read-time">◷ 4 MIN READ</span></div>
            <h2>What is a <span className="highlight-word">loop?</span></h2>
            <p className="lesson-lead">A loop tells your computer to repeat a set of instructions—so you don’t have to write the same steps over and over.</p>
            <div className="analogy-card"><div className="analogy-emoji">🪴</div><div><div className="eyebrow">REAL-WORLD ANALOGY</div><p>Imagine watering <strong>3 plants</strong>. You repeat the same action for each plant: water it, then move to the next.</p></div></div>
            <div className="definition-row"><span className="definition-icon">Aa</span><p><strong>In Python</strong>, a <code>for</code> loop repeats instructions once for every item in a sequence.</p></div>
            <div className="syntax-block"><div className="code-label"><span>THE SHAPE OF A LOOP</span><span>PYTHON</span></div><pre><code><span className="code-purple">for</span> item <span className="code-purple">in</span> sequence:<br />    <span className="code-muted"># instructions to repeat</span></code></pre></div>
            <div className="worked-example"><div className="example-label"><span className="tiny-sun">✳</span> WORKED EXAMPLE</div><p>In our example, <code>range(3)</code> gives us three turns. Each turn adds 2 to <code>x</code> and prints the new value.</p><pre>{codeLines.join("\n")}</pre><div className="example-output"><span>OUTPUT</span><b>7　9　11</b></div></div>
            <button className={`button ${progress.studied ? "button-soft" : "button-primary"}`} onClick={markStudied}>{progress.studied ? "✓ Lesson studied" : "Mark lesson studied"} <span>→</span></button>
            <p className="quiet-note">Studying introduces the topic. It doesn’t count as proof of mastery.</p>
          </section>
          <aside className="panel tutor-panel">
            <div className="tutor-avatar">✳</div><span className="tutor-online"><i /> LOCAL DEMO TUTOR</span>
            <h3>Let’s reason it out.</h3><p>Before you run a loop, ask: what changes each time, and what stays the same?</p>
            <div className="hint-box"><span>💡</span><div><b>HINTS FIRST</b><p>Track <code>x</code> across each turn. The loop variable <code>i</code> counts the turns; it isn’t the value being printed.</p></div></div>
            <div className="tutor-example"><span>TRY SAYING IT</span><p>“Start at 5. Add 2 three times. The final value is…”</p></div>
            <div className="simulated-label">Rule-based lesson content · no external AI connected</div>
          </aside>
        </div>
        <section className="panel application-card"><div><div className="eyebrow">YOUR TURN · UNDERSTANDING EVIDENCE</div><h3>If the loop ran one more time, what would x become?</h3><p>Explain what changes in one short sentence, or enter the value.</p></div><div className="application-form"><input aria-label="Your explanation or answer" placeholder="I think x would..." value={applicationText} onChange={(event) => { setApplicationText(event.target.value); setApplicationChecked(false); }} /><button className="button button-dark" onClick={checkApplication}>Check my thinking <span>→</span></button>{applicationChecked && <span className="inline-result">{applicationText.trim() === "13" || applicationText.toLowerCase().includes("add 2") || applicationText.toLowerCase().includes("increase by 2") ? "✓ Evidence accepted" : "Hint: 11 + 2 = 13"}</span>}</div></section>
      </>
    );
  }

  function renderLogicBuilder() {
    return (
      <>
        {renderHeader("Plan the logic first.", "A tiny plan makes the code easier to understand.")}
        <div className="content-grid logic-layout">
          <section className="panel logic-plan">
            <div className="panel-topline"><span className="pill pill-purple">LOGIC BUILDER</span><span className="read-time">LOOP EXAMPLE</span></div>
            <h2>What are we trying to do?</h2><p className="lesson-lead">Add 2 to a starting number, three times, and show each new value.</p>
            <div className="logic-details">
              <div><span className="logic-detail-icon purple">↓</span><div><b>INPUT</b><p>Starting value: <code>x = 5</code></p></div></div>
              <div><span className="logic-detail-icon blue">↻</span><div><b>REPEAT</b><p>Do the steps <code>3 times</code> (<code>i</code> = 0, 1, 2)</p></div></div>
              <div><span className="logic-detail-icon orange">＋</span><div><b>DECISION / ACTION</b><p>Each turn, increase <code>x</code> by 2</p></div></div>
              <div><span className="logic-detail-icon green">↑</span><div><b>OUTPUT</b><p>Print <code>7, 9, 11</code></p></div></div>
            </div>
            <div className="algorithm-title"><span>ORDERED ALGORITHM</span><span>4 STEPS</span></div>
            <ol className="algorithm-list"><li><i>01</i><span>Set <code>x</code> to 5.</span></li><li><i>02</i><span>Repeat the indented steps 3 times.</span></li><li><i>03</i><span>Add 2 to <code>x</code>.</span></li><li><i>04</i><span>Print the new value of <code>x</code>.</span></li></ol>
          </section>
          <section className="panel flow-panel"><div className="panel-topline"><span className="pill pill-green">FLOWCHART</span><span className="read-time">FOLLOW THE ARROWS ↓</span></div>
            <div className="flowchart">
              <div className="flow-node start-node">START</div><div className="flow-arrow">↓</div>
              <div className="flow-node process-node"><b>Set x = 5</b><small>starting value</small></div><div className="flow-arrow">↓</div>
              <div className="flow-node decision-node"><b>3 turns left?</b><small>i in range(3)</small></div>
              <div className="flow-branches"><span>YES →</span><span>NO ↓</span></div>
              <div className="flow-node action-node"><b>x = x + 2</b><small>update the value</small></div><div className="flow-arrow">↓</div>
              <div className="flow-node action-node"><b>Print x</b><small>show this turn’s value</small></div>
              <div className="flow-loop-back">↶ &nbsp; back for the next turn</div>
              <div className="flow-node end-node">END · output 7, 9, 11</div>
            </div>
          </section>
        </div>
        <div className="logic-footer"><span>ⓘ There is no if/else decision here: <code>range(3)</code> determines the number of turns.</span><button className="button button-primary" onClick={() => { openScreen("Code Laboratory"); setLabTab("Visualizer"); }}>See it step by step <span>→</span></button></div>
      </>
    );
  }

  function renderVisualizer() {
    const currentLine = frame.line;
    return (
      <div className="lab-content">
        <div className="lab-intro"><div><span className="pill pill-purple">DETERMINISTIC TRACER</span><h2>Watch the state change.</h2><p>Supported subset: assignment, <code>for i in range(3)</code>, integer addition and <code>print</code>. No learner code is executed.</p></div><button className="quiet-action" onClick={() => { setTraceIndex(0); setPrediction(""); setPredictionChecked(false); }}>↺ Reset trace</button></div>
        {!predictionChecked ? (
          <div className="prediction-gate"><div className="prediction-mark">?</div><div className="prediction-question"><span className="eyebrow">BEFORE YOU REVEAL THE TRACE</span><h3>What will this code print on the last line?</h3><p>Make your own prediction first. It’s evidence of how you reason—not a grade.</p></div><div className="prediction-actions"><div className="choice-row">{["9", "11", "13"].map((choice) => <button key={choice} className={`choice-button ${prediction === choice ? "selected" : ""}`} onClick={() => setPrediction(choice)}>{choice}</button>)}</div><button className="button button-dark" onClick={checkPrediction}>Lock in prediction <span>→</span></button></div></div>
        ) : (
          <div className="trace-workspace">
            <section className="code-window"><div className="window-title"><span className="window-dots"><i /><i /><i /></span><span>loop_demo.py</span><span className="python-tag">PYTHON</span></div><div className="editor-code">{codeLines.map((line, index) => <div key={line} className={`editor-line ${currentLine === index + 1 ? "active-line" : ""}`}><span className="line-number">{index + 1}</span><code>{line}</code>{currentLine === index + 1 && <span className="line-cursor">◂</span>}</div>)}</div><div className="code-footnote"><span><i /> SAFE · BUILT-IN TRACE ONLY</span><span>STEP {traceIndex + 1} / {traceFrames.length}</span></div></section>
            <section className="state-window"><div className="state-window-heading"><div><span className="eyebrow">LIVE PROGRAM STATE</span><h3>What’s happening?</h3></div><span className="live-tag"><i /> LIVE</span></div><div className="state-readouts"><div className="readout"><span>VARIABLE</span><b>x</b><strong>{frame.x}</strong></div><div className="readout"><span>LOOP INDEX</span><b>i</b><strong>{frame.i === null ? "—" : frame.i}</strong></div></div><div className="output-box"><div><span>OUTPUT SO FAR</span><span>{frame.output.length} {frame.output.length === 1 ? "line" : "lines"}</span></div><strong>{frame.output.length ? frame.output.join("   ") : "Waiting for first print…"}</strong></div><div className="step-explanation"><span className="explain-icon">✦</span><p>{traceDescription}</p></div><div className="trace-controls"><button className="step-button" onClick={() => setTraceIndex(Math.max(0, traceIndex - 1))} disabled={traceIndex === 0}>← Back</button><button className="button button-primary" onClick={() => setTraceIndex(Math.min(traceFrames.length - 1, traceIndex + 1))} disabled={traceIndex === traceFrames.length - 1}>Step forward <span>→</span></button></div></section>
          </div>
        )}
        <div className="trace-note"><span>ⓘ</span><p><strong>How this works:</strong> The built-in tracer displays pre-defined states for this documented example. Unsupported syntax isn’t run; arbitrary code is never executed in the app.</p></div>
        {predictionChecked && <div className="evidence-strip"><span className="evidence-icon">✓</span><div><b>Prediction evidence recorded</b><p>Your answer: {prediction}. {prediction === "11" ? "Correct—well reasoned." : "Review the trace to see why the final value is 11."}</p></div><button className="text-button" onClick={() => openScreen("Practice")}>Apply the idea <span>→</span></button></div>}
      </div>
    );
  }

  function renderExplainer() {
    const curated = explanationCode.trim() === codeLines.join("\n");
    return (
      <div className="lab-content">
        <div className="lab-intro"><div><span className="pill pill-purple">CODE EXPLAINER · LOCAL DEMO</span><h2>Translate code into plain English.</h2><p>Paste the curated loop to see its beginner-friendly, line-by-line explanation.</p></div></div>
        <div className="explainer-grid"><section className="code-input-card"><label htmlFor="explanation-code">YOUR PYTHON CODE</label><textarea id="explanation-code" spellCheck={false} value={explanationCode} onChange={(event) => setExplanationCode(event.target.value)} /><div className="input-card-foot"><span>Text analysis only · never executed</span><button className="quiet-action" onClick={() => setExplanationCode(codeLines.join("\n"))}>Restore demo code ↺</button></div></section>
          <section className="explanation-card"><div className="panel-topline"><span className="pill pill-green">EXPLANATION</span><span className="read-time">BEGINNER FRIENDLY</span></div>{curated ? <ol className="explanation-lines"><li><code>x = 5</code><span>Create a variable called <b>x</b> and give it the starting value 5.</span></li><li><code>for i in range(3):</code><span>Repeat the indented instructions three times. <b>i</b> tracks the turn: 0, 1, then 2.</span></li><li><code>x = x + 2</code><span>Take the current value of <b>x</b>, add 2, then save the new value back into <b>x</b>.</span></li><li><code>print(x)</code><span>Show the updated value. The output is 7, then 9, then 11.</span></li></ol> : <div className="unsupported-message"><span>⌁</span><b>No verified explanation for this snippet yet.</b><p>This local demo has a curated explanation for the loop example only. No AI service is connected.</p></div>}<div className="source-label"><span>ⓘ</span>Generated-style explanation · not verified by execution</div></section></div>
        <div className="verification-note"><b>Keep the sources clear</b><span>Explanation comes from a curated local template. Output facts above are verified by the deterministic tracer—not by this text explanation.</span></div>
      </div>
    );
  }

  function renderDebugger() {
    return (
      <div className="lab-content"><div className="lab-intro"><div><span className="pill pill-orange">AI DEBUGGER · SIMULATED</span><h2>Understand the error before changing code.</h2><p>Choose a prepared example. This demo explains the root cause and leaves your original code untouched.</p></div></div><div className="debugger-grid">
        <article className="debug-card"><div className="debug-type syntax-type">SYNTAX ERROR</div><h3>Missing colon</h3><pre>for i in range(3)<br />    print(i)</pre><div className="debug-message"><b>Root cause</b><p>Python expects a colon at the end of the <code>for</code> statement to begin the indented block.</p></div><div className="debug-hint">Hint: compare this line to the loop syntax in the lesson.</div></article>
        <article className="debug-card"><div className="debug-type runtime-type">RUNTIME ERROR</div><h3>Name not defined</h3><pre>x = 5<br />print(total)</pre><div className="debug-message"><b>Root cause</b><p><code>total</code> has not been assigned a value. The code creates <code>x</code>, but tries to print a different name.</p></div><div className="debug-hint">Hint: check that variable names match exactly.</div></article>
        <article className="debug-card"><div className="debug-type logic-type">LOGIC ERROR</div><h3>Wrong update order</h3><pre>x = 5<br />print(x)<br />x = x + 2</pre><div className="debug-message"><b>Root cause</b><p>The program prints before it adds 2, so the first output is still 5.</p></div><div className="debug-hint">Hint: what should happen before the value is printed?</div></article>
      </div><div className="simulation-banner"><span>ⓘ</span><p>Prepared teaching examples only. This is not a connected AI debugger; code is not executed and your work is never silently rewritten.</p></div></div>
    );
  }

  function renderLaboratory() {
    return (
      <>
        {renderHeader("The Code Laboratory.", "See the steps, explain the lines, or learn from a bug.")}
        <div className="panel lab-panel"><div className="lab-tabs" role="tablist" aria-label="Code laboratory tools">{(["Visualizer", "Code Explainer", "AI Debugger"] as LabTab[]).map((tab) => <button key={tab} role="tab" aria-selected={labTab === tab} className={`lab-tab ${labTab === tab ? "active" : ""}`} onClick={() => setLabTab(tab)}><span>{tab === "Visualizer" ? "◉" : tab === "Code Explainer" ? "≡" : "⌁"}</span>{tab}</button>)}</div>{labTab === "Visualizer" ? renderVisualizer() : labTab === "Code Explainer" ? renderExplainer() : renderDebugger()}</div>
      </>
    );
  }

  function renderPractice() {
    if (store.activeLevel === 2) return renderLevelTwoPractice();
    const hasNextPracticeQuestion =
      getNextPracticePosition(practiceSetIndex, practiceQuestionIndex) !== null;
    return (
      <>
        {renderHeader("Practice makes the logic yours.", `Work through ${practiceQuestionSets.length} curated sets with predictions, code completion, debugging, and algorithm exercises. Feedback appears after each answer, then the next question opens automatically.`)}
        <div className="practice-set-tabs" role="group" aria-label="Practice question sets">
          {practiceQuestionSets.map((set, index) => (
            <button
              aria-pressed={practiceSetIndex === index}
              className="practice-set-tab"
              key={set.title}
              onClick={() => startPracticeSet(index)}
              type="button"
            >
              <small>SET 0{index + 1}</small>
              <span>{set.title}</span>
              <small>{set.questions.length} questions</small>
            </button>
          ))}
        </div>
        <div className="practice-layout">
          {practiceFinished ? (
            <section className="panel practice-card practice-complete" role="status">
              <span className="practice-complete-icon">✓</span>
              <h2>All {totalPracticeQuestions} questions complete!</h2>
              <p>You finished the curated Python loop practice. Correct answers are recorded as prediction, application, or explanation evidence based on the exercise.</p>
              <button className="button button-primary" onClick={() => startPracticeSet(0)}>
                Practice again <span>↻</span>
              </button>
            </section>
          ) : (
            <section className="panel practice-card">
              <div className="practice-card-head">
                <span className="pill pill-purple">
                  SET {practiceSetIndex + 1} OF {practiceQuestionSets.length} · QUESTION {practiceQuestionIndex + 1} OF {currentPracticeSet.questions.length}
                </span>
                <span className="points-label">{currentPracticeQuestion.kind.replace("-", " ").toUpperCase()}</span>
              </div>
              <h2>{currentPracticeQuestion.prompt}</h2>
              <p>{currentPracticeSet.description}</p>
              <pre className="practice-code"><code>{currentPracticeQuestion.code}</code></pre>
              {currentPracticeQuestion.options ? (
                <div className="practice-choices" role="group" aria-label="Answer choices">
                  {currentPracticeQuestion.options.map((choice) => (
                    <button
                      aria-pressed={practiceAnswer === choice}
                      className={`practice-choice ${practiceAnswer === choice ? "selected" : ""}`}
                      disabled={practiceFeedback !== null}
                      key={choice}
                      onClick={() => setPracticeAnswer(choice)}
                      type="button"
                    >
                      <span>{choice}</span>
                      <i>{practiceAnswer === choice ? "✓" : "○"}</i>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="practice-text-answer">
                  <label htmlFor="practice-answer">
                    {currentPracticeQuestion.kind === "missing-code"
                      ? "TYPE THE MISSING PYTHON CODE"
                      : "ENTER YOUR ALGORITHM RESULT"}
                  </label>
                  <input
                    autoComplete="off"
                    disabled={practiceFeedback !== null}
                    id="practice-answer"
                    inputMode={currentPracticeQuestion.kind === "algorithm" ? "numeric" : "text"}
                    onChange={(event) => setPracticeAnswer(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && practiceAnswer.trim()) {
                        event.preventDefault();
                        submitPracticeAnswer();
                      }
                    }}
                    placeholder={currentPracticeQuestion.kind === "missing-code" ? "Enter the missing line" : "Enter the final value"}
                    value={practiceAnswer}
                  />
                </div>
              )}
              {practiceFeedback !== null && (
                <div
                  aria-live="polite"
                  className={`practice-feedback ${practiceFeedback ? "correct-feedback" : "retry-feedback"}`}
                  role="status"
                >
                  <b>{practiceFeedback ? "Correct!" : "Not quite. Here is a hint."}</b>
                  <p>
                    {practiceFeedback
                      ? currentPracticeQuestion.explanation
                      : `${currentPracticeQuestion.hint} Correct answer: ${currentPracticeQuestion.answer}. ${currentPracticeQuestion.explanation}`}
                  </p>
                  <div className="practice-feedback-footer">
                    <small>
                      {hasNextPracticeQuestion
                        ? "The next question opens automatically in 3 seconds."
                        : "The question sets are complete after this feedback."}
                    </small>
                    <button className="text-button" onClick={advancePracticeQuestion} type="button">
                      {hasNextPracticeQuestion ? "Next question now" : "Finish practice"} <span>→</span>
                    </button>
                  </div>
                </div>
              )}
              <button
                className="button button-primary"
                disabled={!practiceAnswer.trim() || practiceFeedback !== null}
                onClick={submitPracticeAnswer}
                type="button"
              >
                {practiceFeedback === null ? "Check answer" : "Answer checked"} <span>→</span>
              </button>
              {practiceFeedback === null && (
                <p className="hint-first">Choose an answer to see a hint or explanation before moving on.</p>
              )}
            </section>
          )}
          <aside className="practice-side"><div className="panel practice-side-card"><div className="side-icon">✳</div><div className="eyebrow">APPLICATION CHALLENGE</div><h3>Now use the pattern.</h3><p>If x starts at 5 and the loop repeats <b>4 times</b>, what is the final value of x?</p><input aria-label="Final value of x after four repetitions" inputMode="numeric" placeholder="Your answer" value={applicationText} onChange={(event) => { setApplicationText(event.target.value); setApplicationChecked(false); }} /><button className="button button-dark" onClick={() => { const answer = applicationText.trim(); const success = answer === "13"; setApplicationChecked(true); if (success) { updateProgress((current) => ({ ...current, progress: { ...current.progress, successfulApplications: current.progress.successfulApplications + 1, needsRevision: false } })); setNotice({ kind: "success", text: "Exactly. 5 + (4 × 2) = 13. Application evidence recorded." }); } else { setNotice({ kind: "error", text: "Hint: start at 5, then add 2 once for each of the 4 turns." }); } void recordBackendEvidence({ kind: "application", correct: success }); }}>Try it <span>→</span></button>{applicationChecked && <div className="hint-first">{applicationText.trim() === "13" ? "✓ Correct reasoning!" : "Hint: 5 + (4 × 2) = ?"}</div>}</div><div className="kind-feedback"><span>💛</span><p><b>Stuck is a step.</b><br />Hints guide your next thought; they don’t replace your work.</p></div></aside>
        </div>
        <div className="practice-bottom"><span>{totalPracticeQuestions} CURATED EXERCISES · AUTO NEXT AFTER FEEDBACK</span><button className="text-button" onClick={() => openScreen("Code Laboratory")}>Open the visualizer <span>→</span></button></div>
      </>
    );
  }

  function renderRecall() {
    const score = recallAnswers.reduce((total, answer, index) => total + Number(answer === recallQuestions[index].answer), 0);
    return (
      <>
        {renderHeader("Can you bring it back?", "A short, no-peeking check-in on something you’ve already studied.")}
        <div className="recall-banner"><div className="recall-symbol">↻</div><div><span className="eyebrow">RECALL & CONSISTENCY LAB</span><h2>Just you and your memory.</h2><p>These 3 questions are eligible because you marked <b>Loops & repetition</b> as studied.</p></div><div className="recall-stats"><span>TOPICS ELIGIBLE</span><b>{progress.studied ? "01" : "00"}</b></div></div>
        {!progress.studied ? <div className="panel empty-recall"><span>◷</span><h3>No recall topics yet.</h3><p>Study a topic first. Recall only draws from topics already introduced to you.</p><button className="button button-primary" onClick={() => openScreen("Learn")}>Go to lesson <span>→</span></button></div> : <div className="recall-layout"><section className="recall-questions">{recallQuestions.map((item, index) => <article className="panel recall-question" key={item.question}><div className="question-count">QUESTION 0{index + 1}<span>LOOPS & REPETITION</span></div><h3>{item.question}</h3><div className="recall-options">{item.options.map((option) => <button key={option} disabled={recallSubmitted} className={`recall-option ${recallAnswers[index] === option ? "chosen" : ""} ${recallSubmitted && option === item.answer ? "correct-answer" : ""}`} onClick={() => setRecallAnswers((answers) => answers.map((answer, answerIndex) => answerIndex === index ? option : answer))}>{option}<span>{recallSubmitted && option === item.answer ? "✓" : recallAnswers[index] === option ? "●" : "○"}</span></button>)}</div></article>)}
          <button className="button button-primary submit-recall" onClick={() => { if (recallSubmitted) { setRecallAnswers(["", "", ""]); setRecallSubmitted(false); setNotice({ kind: "success", text: "Fresh recall attempt ready. Answer without looking at the lesson." }); return; } if (recallAnswers.some((answer) => !answer)) { setNotice({ kind: "error", text: "Answer all 3 questions before submitting." }); return; } submitRecall(); }}>{recallSubmitted ? "Start a new recall attempt ↻" : "Submit recall check"} <span>→</span></button>
          {recallSubmitted && <div className={`recall-result ${score === 3 ? "success-result" : "revision-result"}`}><b>{score}/3 {score === 3 ? "· Retained" : "· Needs revision"}</b><p>{score === 3 ? "You retrieved the idea successfully in this separate recall session." : "Review the loop lesson and practice, then return for another recall attempt."}</p></div>}
        </section><aside className="recall-aside"><div className="panel recall-rules"><div className="eyebrow">WHAT THIS MEANS</div><div className="rule-row"><i className="rule-dot studied-dot" /><span><b>Studied</b><small>Introduced to the topic</small></span></div><div className="rule-row"><i className="rule-dot understood-dot" /><span><b>Understood</b><small>Prediction + application or explanation evidence</small></span></div><div className="rule-row"><i className="rule-dot retained-dot" /><span><b>Retained</b><small>Successful later recall</small></span></div><div className="rule-row"><i className="rule-dot revision-dot" /><span><b>Needs revision</b><small>Recall attempt not yet successful</small></span></div><div className="rules-footnote">Transparent prototype rules, not a validated mastery score.</div></div></aside></div>}
      </>
    );
  }

  function renderProgress() {
    const applicationEvidenceCount =
      progress.successfulApplications + (progress.successfulExplanations ?? 0);
    const evidence = [
      { title: "Introduced to loops", description: progress.studied ? "Lesson marked studied" : "Complete the loop lesson to record introduction", status: progress.studied },
      { title: "Output prediction", description: progress.correctPredictions ? `${progress.correctPredictions} correct prediction${progress.correctPredictions === 1 ? "" : "s"} recorded` : "Predict the loop output before revealing it", status: progress.correctPredictions > 0 },
      { title: "Applied or explained the concept", description: applicationEvidenceCount ? `${progress.successfulApplications} successful application${progress.successfulApplications === 1 ? "" : "s"} · ${progress.successfulExplanations ?? 0} explanation${progress.successfulExplanations === 1 ? "" : "s"}` : "Complete a code task or explain a debugging fix", status: applicationEvidenceCount > 0 },
      { title: "Later recall", description: progress.recallAttempts ? `${progress.recallAttempts} attempt${progress.recallAttempts === 1 ? "" : "s"} · ${progress.successfulRecall ? "successful" : "revision recommended"}` : "Recall the topic in a separate session", status: progress.successfulRecall },
    ];
    return (
      <>
        {renderHeader("Your progress, with receipts.", "See the evidence behind every learning state.")}
        <div className="progress-summary"><div className="progress-score"><span>LOOPS & REPETITION</span><b>{stateLabels[learningState]}</b><p>{learningState === "retained" ? "You’ve shown later recall." : learningState === "understood" ? "You’ve predicted and applied the idea." : learningState === "studied" ? "You’ve been introduced to the idea." : learningState === "needs revision" ? "A recall attempt suggests reviewing this topic." : "Start with the lesson to record this topic."}</p></div><div className="progress-counters"><div><b>{completedActivities}<small>/4</small></b><span>ACTIVITIES</span></div><div><b>{progress.recallAttempts}</b><span>RECALL ATTEMPTS</span></div></div></div>
        <div className="progress-layout"><section className="panel evidence-panel"><div className="panel-topline"><span className="pill pill-purple">UNDERSTANDING EVIDENCE</span><span className="read-time">PYTHON LOOPS</span></div><h2>What you’ve demonstrated</h2><div className="evidence-list">{evidence.map((item, index) => <div className="evidence-item" key={item.title}><span className={`evidence-check ${item.status ? "is-done" : ""}`}>{item.status ? "✓" : String(index + 1).padStart(2, "0")}</span><div><b>{item.title}</b><p>{item.description}</p></div><span className={`evidence-status ${item.status ? "complete" : ""}`}>{item.status ? "RECORDED" : "NOT YET"}</span></div>)}</div><div className="separation-note"><span>ⓘ</span><p>Lesson completion is tracked separately from understanding. A completed lesson alone never marks this topic as understood.</p></div></section><aside className="panel level-progress-panel"><div className="eyebrow">WORLD PROGRESSION</div><h3>Three worlds, one step at a time.</h3>{([1, 2, 3] as Level[]).map((level) => <div className={`level-progress-row ${isLevelUnlocked(level, progress) ? "unlocked" : ""}`} key={level}><span>{isLevelUnlocked(level, progress) ? "✓" : "🔒"}</span><div><b>Level {level} · {["Starter World", "Hacker World", "Developer World"][level - 1]}</b><small>{isLevelComplete(level, progress) ? "Completed" : isLevelUnlocked(level, progress) ? "Unlocked" : `Requires Level ${level - 1} completion`}</small></div></div>)}<button className="text-button" onClick={() => openScreen("Level Selection")}>View world requirements <span>→</span></button></aside></div>
        {storageError && <div className="storage-warning">Local storage is unavailable. Progress may not persist after you leave this page.</div>}
      </>
    );
  }

  function renderLevelSelection() {
    return (
      <>
        {renderHeader("Choose your world.", "Preview any world. Previews never change your active level or progress.")}
        <div className="level-intro-note"><span>ⓘ</span><p><b>Sequential unlocks</b> are based on completed learning activities and an assessment—not a button click. {backendStatus === "connected" ? "The API stores your active level and unlocks." : "This demo stores your active level and unlocks in this browser."} Previews never change your active level or progress.</p></div>
        <div className="world-grid">{([1, 2, 3] as Level[]).map((level) => {
          const unlocked = isLevelUnlocked(level, progress);
          const completed = isLevelComplete(level, progress);
          const active = store.activeLevel === level;
          const previewing = previewLevel === level;
          const name = ["Starter World", "Hacker World", "Developer World"][level - 1];
          return <article className={`world-card world-${level} ${previewing ? "previewing" : ""}`} key={level}><div className="world-card-top"><span className="world-number">0{level}</span><span className={`world-status ${unlocked ? "world-open" : ""}`}>{unlocked ? completed ? "COMPLETED" : "UNLOCKED" : "LOCKED"}</span></div><div className="world-art">{level === 1 ? <><div className="starter-sun">✳</div><div className="starter-hill hill-back" /><div className="starter-hill hill-front" /><span className="starter-rocket">🚀</span></> : level === 2 ? <><div className="terminal-grid" /><div className="terminal-window"><span>›_</span><i>0101<br />1010<br />0011</i></div></> : <><div className="ide-topbar"><i /><i /><i /></div><div className="ide-lines"><span>01</span>const build = () =&gt; {"{"}<br /><span>02</span>　logic: true,<br /><span>03</span>　care: always<br /><span>04</span>{"}"}</div></>}</div><div className="world-card-body"><div className="world-kicker">LEVEL 0{level}</div><h2>{name}</h2><p>{["Colorful, friendly, and made for your first big ideas.", "Dark terminal vibes for focused problem-solving.", "A calm, professional space for building confidently."][level - 1]}</p>{!unlocked && <div className="unlock-requirement"><span>🔒</span><span>{level === 2 ? "Requires Starter World completion + assessment" : "Requires Hacker World completion + assessment"}</span></div>}{unlocked && <div className="unlock-requirement unlocked-requirement"><span>✓</span><span>{completed ? "All required learning activities complete" : "Available to activate"}</span></div>}<div className="world-buttons"><button className="button button-preview" onClick={() => { setPreviewLevel(level); setScreen("Level Selection"); setNotice({ kind: "success", text: `Previewing ${name}. Your active world and progress are unchanged.` }); }}>Preview world</button><button className={`button ${active ? "button-soft" : "button-dark"}`} disabled={!unlocked || active} onClick={() => activateLevel(level)}>{active ? "Active" : unlocked ? "Enter world" : "Locked"}</button></div></div></article>;
        })}</div>
        <section className="assessment-panel"><div className="assessment-icon">✦</div><div><span className="eyebrow">LEVEL 1 COMPLETION CHECK</span><h3>Finish the full learning cycle to unlock Hacker World.</h3><p>Required: mark the lesson studied, make a correct prediction, complete an application or explanation task, and pass all 3 later recall questions. Current progress: {completedActivities}/4 activities · {progress.levelOneAssessment ? "assessment passed" : "assessment pending"}.</p></div><button className="button button-primary" onClick={() => openScreen(!progress.studied ? "Learn" : !progress.correctPredictions || (!progress.successfulApplications && !progress.successfulExplanations) ? "Practice" : "Recall & Consistency")}>{levelTwoUnlocked ? "Starter World complete ✓" : "Continue requirements →"}</button></section>
      </>
    );
  }

  function renderScreen() {
    switch (screen) {
      case "Dashboard": return renderDashboard();
      case "Learn": return renderLearn();
      case "Python Course": return <PythonCourse />;
      case "Logic Builder": return renderLogicBuilder();
      case "Code Laboratory": return renderLaboratory();
      case "Practice": return renderPractice();
      case "GitHub": return <GitHubWorkspace />;
      case "Recall & Consistency": return renderRecall();
      case "My Progress": return renderProgress();
      case "Level Selection": return renderLevelSelection();
    }
  }

  return (
    <main className={`app-shell theme-level-${currentLevel}`}>
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => openScreen("Dashboard")} aria-label="LogicForge AI home"><span className="brand-mark">L<span>F</span></span><span className="brand-name">logicforge<span>AI</span><small>Understand the Logic.<br />Master the Code.</small></span></button>
        <div className="sidebar-label">YOUR WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">{navigation.map((item) => <button className={`nav-item ${screen === item.name ? "nav-active" : ""}`} key={item.name} onClick={() => openScreen(item.name)} aria-current={screen === item.name ? "page" : undefined}><span className="nav-icon">{item.icon}</span><span>{item.name}</span>{item.name === "Recall & Consistency" && progress.studied && !progress.successfulRecall && <i className="nav-indicator" />}{item.name === "Code Laboratory" && <span className="nav-chevron">⌄</span>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="streak-card"><div className="streak-flame">✳</div><div><b>Your spark is growing!</b><span>{completedActivities} of 4 activities complete</span><div className="streak-track"><i style={{ width: `${completedActivities * 25}%` }} /></div></div></div><div className="profile-row"><div className="profile-avatar">A</div><div className="profile-name"><b>Alex Morgan</b><span>Curious learner</span></div><button className="profile-menu" aria-label="Profile menu">···</button></div><div className="local-storage-label"><i />{backendStatus === "connected" ? "FASTAPI BACKEND · SYNCED" : backendStatus === "connecting" ? "CONNECTING TO FASTAPI..." : backendStatus === "error" ? "BACKEND ERROR · LOCAL COPY ACTIVE" : "LOCAL DEMO · PROGRESS SAVED HERE"}</div></div>
      </aside>
      <div className="main-column">      <header className="topbar"><div className="breadcrumb"><span>My workspace</span><i>›</i><b>{screen}</b>{previewLevel !== null && <span className="preview-tag">PREVIEW ONLY</span>}</div><div className="topbar-actions"><button className="help-button" onClick={() => setNotice({ kind: "success", text: `Python Course includes a real OpenAI tutor when configured. Code Laboratory examples are curated local demos. UVE backend: ${backendStatus}.` })}><span>?</span> Help</button><button className="notification-button" aria-label="Notifications">♧<i /></button><div className="top-avatar">A</div></div></header>
        <div className="content-area">{previewLevel !== null && <div className="preview-banner"><span>◉</span><p><b>Preview mode · {["", "Starter World", "Hacker World", "Developer World"][previewLevel]}</b> — temporary styling only; your active level and progress are unchanged.</p><button onClick={() => { setPreviewLevel(null); setNotice({ kind: "success", text: `Back to your active Level ${store.activeLevel} world.` }); }}>Exit preview <span>×</span></button></div>}
          {backendStatus === "error" && <div role="alert" className="storage-warning">FastAPI sync failed: {backendError} Progress is currently available only in browser storage.</div>}
          {storageError && <div className="storage-warning">Progress storage is unavailable, so this session may not persist after you leave the page.</div>}
          {renderScreen()}
          <footer className="app-footer"><span>LOGICFORGE AI <i>·</i> UNDERSTAND THE LOGIC. MASTER THE CODE.</span><span>COLLEGE PROJECT PROTOTYPE · {currentLevel === 1 ? "STARTER WORLD" : currentLevel === 2 ? "HACKER WORLD" : "DEVELOPER WORLD"}</span></footer>
        </div>
      </div>
      {notice && <div role="status" className={`toast toast-${notice.kind}`}><span>{notice.kind === "success" ? "✓" : "!"}</span>{notice.text}<button onClick={() => setNotice(null)} aria-label="Dismiss notification">×</button></div>}
    </main>
  );
}
