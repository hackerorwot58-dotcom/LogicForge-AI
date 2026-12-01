# LogicForge AI

**Understand the Logic. Master the Code.**

LogicForge AI is a Python-first learning prototype with a searchable beginner-to-advanced course, practical automation/data/web tracks, and a Google Gemini-powered tutor and learning-path planner. It includes a responsive Next.js frontend and a FastAPI UVE service. The UI works with browser-local progress by default and can sync learning evidence, level unlocks, and active level to the persistent API when configured. SQLite is the local backend default, with optional PostgreSQL support. A Render blueprint is included for a frontend-only demo; this is not yet a production learning platform.

For a detailed explanation of the architecture, folders, files, data flow, and terminology, see [PROJECT_GUIDE.md](./PROJECT_GUIDE.md).

## Run locally

Requirements: Node.js 20.9 or later, npm, and Python 3.10 or later.

Prepare the backend once, then start both the API and website together:

```powershell
Set-Location backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Set-Location ..
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `npm run dev` starts FastAPI before Next.js and stops both when you stop the dev command. It reuses a healthy FastAPI server already running on port 8000.

To enable frontend-to-API synchronization and the AI tutor, copy the environment example to `.env.local` before starting Next.js:

```powershell
Copy-Item .env.example .env.local
```

Create a free-tier Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY` in `.env.local`. The default model is `gemini-3.5-flash-lite`; set `GEMINI_MODEL` if you need another model available to your account. Keep the key server-side: do not add a `NEXT_PUBLIC_` prefix, commit it, or paste it into chat. Restart Next.js after changing environment settings. Gemini free-tier use has quotas, and Google says free-tier prompts may be used to improve its products. Tutor questions and learning preferences are sent to Google; do not include passwords or private information. The learner's optional nickname is not sent.

The public backend URL setting contains no secret. The API is available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs). By default it creates `backend/data/logicforge.db` and seeds an internal demo learner and the loop topic; there are no demo credentials or authentication. When the API is unavailable, the UI keeps progress in browser storage and displays an explicit sync error. The AI tutor reports a setup message if its key is missing.

To use PostgreSQL, create a database and provide a connection URL through the environment; do not commit credentials:

```powershell
$env:DATABASE_URL = "postgresql+psycopg://<user>:<password>@localhost:5432/logicforge"
uvicorn app.main:app --reload
```

The local API accepts only the documented evidence event types and fixed loop trace. It never executes learner code.

## Deploy a frontend demo on Render

The root `render.yaml` describes a frontend-only demo service. It does not
deploy FastAPI; progress stays in this browser unless you configure a backend
separately. Connect the GitHub repository to Render and deploy the blueprint.
Enter `GEMINI_API_KEY` in Render's private environment settings when prompted;
never add it to `render.yaml` or Git. The model setting defaults to
`gemini-3.5-flash-lite`.

**This is for a controlled demo, not a public production launch.** The app has
no user accounts or shared AI request limits, so a public AI endpoint could
consume your Gemini quota. Add authentication and a centralized rate/usage
limit before sharing it publicly. The optional FastAPI API also uses one
shared demo learner and must not be exposed as a multi-user service. Gemini
free-tier prompts may be used to improve Google products. Check Google's
current terms and quotas.

## GitHub connection

The **GitHub** workspace supports public repository browsing without sign-in. Enter a public repository URL or `owner/repository` to view its metadata, top-level files, and a plain-text README preview. The app does not clone repositories, execute repository code, or write/push changes.

To enable account sign-in for your deployment, create a GitHub OAuth App and set its callback URL to the exact value in `GITHUB_REDIRECT_URI` (for local development, `http://localhost:3000/api/github/callback`). Copy the OAuth app's client ID and secret into `.env.local`, then generate a session encryption secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set the generated value as `GITHUB_SESSION_SECRET`; never expose these values with a `NEXT_PUBLIC_` prefix or commit `.env.local`. Restart Next.js after changing the environment. The OAuth flow requests no repository scopes; the access token stays in a short-lived encrypted, HttpOnly cookie and is used only for GitHub identity and public API rate limits. Private repository access and write permissions are not requested.

Useful commands:

```bash
npm test
npm run test:e2e
npm run lint
npm run build
```

`npm test` compiles the TypeScript tests into a temporary directory, runs them
with Node's test runner, and cleans up afterward. GitHub Actions runs the
frontend tests, browser regression tests, lint, production build, and FastAPI
tests for pushes to `main` and pull requests. For local browser tests, start
the app with `npm run dev` first.

## Implemented prototype

- **Learning journey:** Dashboard, personalized lessons, Python Course, Logic Builder, code laboratory, curated practice, recall, progress evidence, and level selection.
- **Personalized first visit:** New learners choose their Python experience, learning goal, weekly study time, and preferred learning style. Gemini generates an eight-topic path from the existing course. The optional nickname stays in the browser; only learning preferences are sent to Google. Profile, path, and completed path topics are saved in browser storage.
- **Redesigned dashboard:** A dark developer-style interface shows the learner's path, next lesson, and saved completion progress. Learners can edit preferences and regenerate the path.
- **Python Course:** A searchable catalog of 60+ topics, from beginner foundations through advanced Python, plus automation, data, and web/API tracks. Each topic includes a summary, learning goals, and examples where useful.
- **Continue learning:** Learn presents the eight personalized topics in order, with lesson navigation and path reasons. Marking a topic complete updates the dashboard and opens the next incomplete lesson.
- **Foundational learning cycle:** Python and the interpreter, printing and input, and variables use a curated path: understand a short explanation, predict an answer, write a small line of code, and get hint-first feedback. Completing a lesson schedules a browser-local memory check after 1 day, then 3, 7, 14, and 30 days after successful reviews. Reviews appear when the learner returns; they are not push notifications.
- **Gemini tutor:** The Python Course sends the selected topic and recent conversation to Google Gemini using a server-side key. The tutor assumes no coding experience, explains simply, and offers a hint before revealing an answer. No code execution tools are enabled. Free-tier prompts may be used by Google to improve its products; model output can be wrong and should be checked.
- **Guided lessons:** Topics outside the three foundational learning cycles can use “Teach me this topic,” which asks Gemini for a friendly, short lesson for someone with no coding experience (under 130 words): a plain-language idea, tiny example, brief line-by-line notes, expected output, and one check question. The tutor is instructed not to claim it executed code.
- **Settings:** View and edit the learning profile, see whether progress is syncing with FastAPI or kept in browser storage, and retry the connection. FastAPI currently uses one shared demo learner; this is not private per-user storage.
- **Logic Builder:** Displays inputs, repeat count, actions, output, an ordered algorithm, and a simple flowchart for the same loop.
- **Code Visualizer:** A deterministic tracer for the single documented program `x = 5; for i in range(3): x = x + 2; print(x)`. It supports forward/back/reset and shows line, `x`, `i`, and output. It does not execute learner code or claim general Python support.
- **Code Explainer:** Accepts pasted text but only explains the curated loop. Other snippets receive a clear unsupported message. The explanation is a local template and is not verified by execution.
- **Debugger:** Prepared syntax, runtime, and logic examples show root causes and hints. It does not execute or silently rewrite code and is not connected to AI.
- **Practice and recall:** Practice includes 30 validated loop exercises across six selectable sets: output prediction, variable tracing, code completion, debugging, and short algorithm problems. Typed code answers are checked with whitespace-insensitive matching. Feedback is followed by automatic advancement after 2.5 seconds, with a manual next control. Correct answers record prediction, application, or explanation evidence according to exercise type. Recall offers three loop questions only after the learner marks the lesson studied. Recall timing is not enforced; it is a separate demo attempt, not a measured spaced-repetition schedule.
- **Foundational reviews:** The first three topics have separate, browser-local review dates and quick recall questions. These reviews are not connected to the existing loop-focused UVE evidence, do not sync across devices, and do not send reminders when the app is closed.
- **Understanding Verification Engine (UVE):** Transparent frontend rules track `studied`, `understood`, `retained`, and `needs revision`. Lesson completion stays separate from understanding. The progress screen shows the evidence behind the current state. This is not a scientifically validated score.
- **FastAPI UVE service:** `backend/app/` records study, prediction, application, explanation, recall, assessment, and challenge evidence. It derives transparent topic states, gates recall eligibility, enforces sequential level unlocks, and stores demo progress. SQLite is the local default; PostgreSQL is supported with `DATABASE_URL`.
- **Optional frontend sync:** Set `NEXT_PUBLIC_LOGICFORGE_API_URL` in `.env.local` to connect the UI to the demo learner. Evidence submissions and level activation are sent to FastAPI; API responses refresh the UI from persisted state. Errors remain visible and browser storage continues as a local copy.
- **GitHub workspace:** Public repositories can be explored without an account. Optional GitHub OAuth verifies a user's GitHub identity and can raise public API rate limits; it does not grant private-repository or write access.
- **Three worlds:** All levels can be previewed; preview styling is temporary and does not change the active level or evidence. Starter is unlocked initially. Hacker unlocks after the Starter learning cycle and recall assessment. Developer unlocks only after a Hacker challenge and separate assessment. Active level and unlocks persist in the API when configured, otherwise in browser storage.
- **Responsive accessible UI:** Keyboard-focus styling, labeled controls, status feedback, responsive layouts, and reduced-motion support are included.

## Architecture and limitations

- **Frontend:** Next.js App Router, React, TypeScript, and Tailwind CSS v4.
- **Learning rules and tracer:** `src/lib/learning.ts`; deterministic trace frames and unlock/evidence derivation are explicit and covered by focused tests.
- **Persistence:** Browser `localStorage` is the fallback/local copy. With the optional API URL configured, FastAPI uses SQLite or PostgreSQL as the progress source of truth. The demo learner is fixed and unauthenticated; do not expose this prototype as a multi-user service.
- **Personalized paths:** The learner profile and generated path are saved only in the current browser; they do not sync to FastAPI or across devices. The path planner needs the server-side Gemini key. Only learning preferences (not nickname) are sent to Google. AI plans can be imperfect.
- **Topic review scope:** The spaced review cycle currently covers only the first three Python topics and is saved in this browser. It has no account sync, notifications, or validated mastery scoring.
- **Not implemented:** Authenticated learning accounts, AI request rate limits, conversation history persistence, Monaco Editor, arbitrary Python execution, isolated execution workers, a production deployment, or a validated mastery model. The Render blueprint is for a frontend-only demo. GitHub OAuth requires deployment-owned credentials and is limited to sign-in/public read access. The API tables are created at startup; a migration system is future work. No credentials or external service are assumed.
- **Safety:** Learner-provided text in the explainer is not run. The visualizer only steps through a fixed, built-in trace. Do not treat this client-side prototype as a security boundary.

## Architecture direction for a production follow-up

Add authenticated users, request rate limits, abuse monitoring, and database migrations before real deployment. Review Google Gemini's data handling and free-tier usage limits. If general code execution is added, use an isolated restricted worker with strict CPU, memory, time, filesystem, and network limits; never execute learner code in the web process.

## Short demo script

1. On a first visit, complete the learning profile and generate an eight-topic path. Explain that the nickname stays local and learning preferences go to Google Gemini.
2. On the dashboard, show the personalized greeting, next lesson, and path progress. Continue into a path topic and mark it complete.
3. Open **Python Course**, search for a topic, and show its learning goals and read-only example. With `GEMINI_API_KEY` configured locally, ask the tutor a question; without it, show the setup message. Do not share the API key.
4. Open **Learn**, browse the eight personalized topics, choose **Teach me this topic**, and review the step-by-step explanation and comprehension check. Explain that Gemini output may be imperfect and code is not executed.
5. Open **Settings** to review learning preferences and the progress connection status.
6. Open **Logic Builder** and point out the input, repeat count, ordered steps, and flowchart.
7. Open **Code Laboratory → Visualizer**. Predict the final output (`11`) before locking the answer. Step through the trace and show `x` as 5, 7, 9, 11; `i` as 0, 1, 2; and output as 7, 9, 11. Try Back and Reset.
8. In **Practice**, try an output prediction, fill in a missing code line, diagnose a loop bug, and solve an algorithm question. Show feedback-driven automatic progression and the separate four-turn application (`13`).
9. Open **Recall & Consistency** for three questions. Show a failed attempt setting “Needs revision,” then retry with all correct answers to record “Retained.”
10. Open **My Progress** to show the evidence. In **Level Selection**, preview Hacker World and exit without changing the active world. Complete the Starter requirements to unlock Hacker World; its challenge and assessment are required to unlock Developer World.
11. Show the Explainer's unsupported-snippet message and the prepared Debugger examples. Clarify that those local features are not connected to an AI service.

## Acceptance checks

- [ ] `npm run dev` opens the app without an external service or credentials.
- [ ] Completing the lesson alone records `Studied`, not `Understood`.
- [ ] A correct prediction plus a successful application or explanation records `Understood`.
- [ ] Successful recall records `Retained`; a failed recall attempt shows `Needs revision`.
- [ ] Recall is unavailable until a topic is marked studied.
- [ ] The built-in visualizer reaches `x = 11`, `i = 0, 1, 2`, and output `7, 9, 11`, with working Back, Forward, and Reset controls.
- [ ] Practice offers six validated five-question sets, including multiple-choice and typed answers, and automatically advances after feedback.
- [ ] Arbitrary code is never executed by the visualizer or explainer.
- [ ] The Python Course searches and filters topics, and the AI tutor returns a topic-focused response when configured.
- [ ] The tutor shows a clear setup error without a key and never exposes the server-side key to browser code.
- [ ] First visit asks for the selected learner preferences and generates an eight-topic path from known course topics.
- [ ] The nickname is not sent to the path API; saved profile and path survive a page refresh in the same browser.
- [ ] Marking a path lesson complete updates the dashboard and Continue learning opens the next incomplete topic.
- [ ] Learn shows the generated topics in order; Python Course can browse the entire catalog.
- [ ] Guided lessons assume no coding experience, use friendly everyday language, stay under 130 words, and include a tiny example, brief line-by-line notes, expected output, and one check question.
- [ ] The first three Python topics guide learners through an explanation, prediction, code practice, feedback, and a saved review date; due reviews can be completed and rescheduled.
- [ ] Settings displays the learner profile and progress connection status, and allows editing preferences or retrying sync.
- [ ] Level previews do not alter active level or stored evidence.
- [ ] Level 2 cannot activate before Level 1 completion; Level 3 cannot activate before Level 2 challenge and assessment.
- [ ] Progress remains available after refresh in the same browser.
- [ ] Public GitHub repositories can be explored without sign-in, while malformed URLs and private repositories are rejected.
- [ ] GitHub sign-in is available only when server-side OAuth settings are configured; session cookies are HttpOnly and encrypted.
- [ ] FastAPI seeds a demo learner, records evidence and persists progress in SQLite.
- [ ] With `NEXT_PUBLIC_LOGICFORGE_API_URL` configured, the frontend syncs evidence and level activation to FastAPI and refreshes from the API response.
- [ ] Backend tests reject recall before study and prevent sequential level bypass.
- [ ] `npm run lint`, `npm run build`, and the focused learning-rule tests pass.

Run backend tests from the `backend` directory:

```powershell
pytest
```
