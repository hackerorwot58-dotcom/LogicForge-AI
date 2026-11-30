# LogicForge AI

**Understand the Logic. Master the Code.**

LogicForge AI is a Python-first programming-learning prototype focused on evidence of understanding rather than lesson completion alone. It includes a responsive Next.js frontend and a FastAPI UVE service. The UI works with browser-local progress by default and can sync learning evidence, level unlocks, and active level to the persistent API when configured. SQLite is the local backend default, with optional PostgreSQL support. It is not a deployed service or a production learning platform.

## Run locally

Requirements: Node.js 20.9 or later and npm. For the backend, Python 3.10 or later.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without API configuration, progress is saved in this browser's `localStorage` under `logicforge-learning-v1`. The backend can be started separately:

```powershell
Set-Location backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

To enable frontend-to-API synchronization, copy the frontend environment example to `.env.local` before starting Next.js:

```powershell
Copy-Item .env.example .env.local
```

The public URL setting contains no secret. Start the backend and frontend in separate terminals. The API is available at [http://localhost:8000/docs](http://localhost:8000/docs). By default it creates `backend/data/logicforge.db` and seeds an internal demo learner and the loop topic; there are no demo credentials or authentication. When the API is unavailable, the UI keeps progress in browser storage and displays an explicit sync error.

To use PostgreSQL, create a database and provide a connection URL through the environment; do not commit credentials:

```powershell
$env:DATABASE_URL = "postgresql+psycopg://<user>:<password>@localhost:5432/logicforge"
uvicorn app.main:app --reload
```

The local API accepts only the documented evidence event types and fixed loop trace. It never executes learner code.

## GitHub connection

The **GitHub** workspace supports public repository browsing without sign-in. Enter a public repository URL or `owner/repository` to view its metadata, top-level files, and a plain-text README preview. The app does not clone repositories, execute repository code, or write/push changes.

To enable account sign-in for your deployment, create a GitHub OAuth App and set its callback URL to the exact value in `GITHUB_REDIRECT_URI` (for local development, `http://localhost:3000/api/github/callback`). Copy the OAuth app's client ID and secret into `.env.local`, then generate a session encryption secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set the generated value as `GITHUB_SESSION_SECRET`; never expose these values with a `NEXT_PUBLIC_` prefix or commit `.env.local`. Restart Next.js after changing the environment. The OAuth flow requests no repository scopes; the access token stays in a short-lived encrypted, HttpOnly cookie and is used only for GitHub identity and public API rate limits. Private repository access and write permissions are not requested.

Useful commands:

```bash
npm run lint
npm run build
```

Run the focused learning-rule tests by compiling the TypeScript test files to a temporary CommonJS output directory and running them with Node's built-in test runner:

```powershell
npx tsc --module commonjs --target es2022 --moduleResolution node --esModuleInterop --skipLibCheck --types node --outDir .test-output src/lib/learning.ts src/lib/github.ts tests/learning.test.ts tests/github.test.ts
node --test .test-output/tests/learning.test.js .test-output/tests/github.test.js
Remove-Item -Recurse -Force .test-output
```

## Implemented prototype

- **Learning journey:** Dashboard, loop lesson, Logic Builder, code laboratory, curated practice, recall, progress evidence, and level selection.
- **Tutor lesson:** Local curated content includes an analogy, definition, syntax, worked example, application question, and hints-first response. No AI model or external AI API is connected.
- **Logic Builder:** Displays inputs, repeat count, actions, output, an ordered algorithm, and a simple flowchart for the same loop.
- **Code Visualizer:** A deterministic tracer for the single documented program `x = 5; for i in range(3): x = x + 2; print(x)`. It supports forward/back/reset and shows line, `x`, `i`, and output. It does not execute learner code or claim general Python support.
- **Code Explainer:** Accepts pasted text but only explains the curated loop. Other snippets receive a clear unsupported message. The explanation is a local template and is not verified by execution.
- **Debugger:** Prepared syntax, runtime, and logic examples show root causes and hints. It does not execute or silently rewrite code and is not connected to AI.
- **Practice and recall:** Practice includes 30 validated loop exercises across six selectable sets: output prediction, variable tracing, code completion, debugging, and short algorithm problems. Typed code answers are checked with whitespace-insensitive matching. Feedback is followed by automatic advancement after 2.5 seconds, with a manual next control. Correct answers record prediction, application, or explanation evidence according to exercise type. Recall offers three loop questions only after the learner marks the lesson studied. Recall timing is not enforced; it is a separate demo attempt, not a measured spaced-repetition schedule.
- **Understanding Verification Engine (UVE):** Transparent frontend rules track `studied`, `understood`, `retained`, and `needs revision`. Lesson completion stays separate from understanding. The progress screen shows the evidence behind the current state. This is not a scientifically validated score.
- **FastAPI UVE service:** `backend/app/` records study, prediction, application, explanation, recall, assessment, and challenge evidence. It derives transparent topic states, gates recall eligibility, enforces sequential level unlocks, and stores demo progress. SQLite is the local default; PostgreSQL is supported with `DATABASE_URL`.
- **Optional frontend sync:** Set `NEXT_PUBLIC_LOGICFORGE_API_URL` in `.env.local` to connect the UI to the demo learner. Evidence submissions and level activation are sent to FastAPI; API responses refresh the UI from persisted state. Errors remain visible and browser storage continues as a local copy. No AI model/API is connected.
- **GitHub workspace:** Public repositories can be explored without an account. Optional GitHub OAuth verifies a user's GitHub identity and can raise public API rate limits; it does not grant private-repository or write access.
- **Three worlds:** All levels can be previewed; preview styling is temporary and does not change the active level or evidence. Starter is unlocked initially. Hacker unlocks after the Starter learning cycle and recall assessment. Developer unlocks only after a Hacker challenge and separate assessment. Active level and unlocks persist in the API when configured, otherwise in browser storage.
- **Responsive accessible UI:** Keyboard-focus styling, labeled controls, status feedback, responsive layouts, and reduced-motion support are included.

## Architecture and limitations

- **Frontend:** Next.js App Router, React, TypeScript, and Tailwind CSS v4.
- **Learning rules and tracer:** `src/lib/learning.ts`; deterministic trace frames and unlock/evidence derivation are explicit and covered by focused tests.
- **Persistence:** Browser `localStorage` is the fallback/local copy. With the optional API URL configured, FastAPI uses SQLite or PostgreSQL as the progress source of truth. The demo learner is fixed and unauthenticated; do not expose this prototype as a multi-user service.
- **Not implemented:** Authenticated learning accounts, real AI integration, Monaco Editor, arbitrary Python execution, isolated execution workers, deployment, or a validated mastery model. GitHub OAuth requires deployment-owned credentials and is limited to sign-in/public read access. The API tables are created at startup; a migration system is future work. No credentials or external service are assumed.
- **Safety:** Learner-provided text in the explainer is not run. The visualizer only steps through a fixed, built-in trace. Do not treat this client-side prototype as a security boundary.

## Architecture direction for a production follow-up

Add authenticated users and database migrations before real deployment. Put any real model integration behind server-side application prompts and keep API keys out of the browser. If general code execution is added, use an isolated restricted worker with strict CPU, memory, time, filesystem, and network limits; never execute learner code in the web process.

## Short demo script

1. Open the dashboard and introduce the shared example: start `x` at 5, repeat three times, add 2, then print.
2. Open **Learn**, review the plant-watering analogy and syntax, mark the topic studied, and answer the one-more-iteration application question (`13`).
3. Open **Logic Builder** and point out the input, repeat count, ordered steps, and flowchart.
4. Open **Code Laboratory → Visualizer**. Predict the final output (`11`) before locking the answer. Step through the trace and show `x` as 5, 7, 9, 11; `i` as 0, 1, 2; and output as 7, 9, 11. Try Back and Reset.
5. In **Practice**, try an output prediction, fill in a missing code line, diagnose a loop bug, and solve an algorithm question. Show feedback-driven automatic progression and the separate four-turn application (`13`).
6. Open **Recall & Consistency** for three questions. Show a failed attempt setting “Needs revision,” then retry with all correct answers to record “Retained.”
7. Open **My Progress** to show the evidence. In **Level Selection**, preview Hacker World and exit without changing the active world. Complete the Starter requirements to unlock Hacker World; its challenge and assessment are required to unlock Developer World.
8. Show the Explainer's unsupported-snippet message and the prepared Debugger examples. Clarify that those local features are not connected to an AI service.

## Acceptance checks

- [ ] `npm run dev` opens the app without an external service or credentials.
- [ ] Completing the lesson alone records `Studied`, not `Understood`.
- [ ] A correct prediction plus a successful application or explanation records `Understood`.
- [ ] Successful recall records `Retained`; a failed recall attempt shows `Needs revision`.
- [ ] Recall is unavailable until a topic is marked studied.
- [ ] The built-in visualizer reaches `x = 11`, `i = 0, 1, 2`, and output `7, 9, 11`, with working Back, Forward, and Reset controls.
- [ ] Practice offers six validated five-question sets, including multiple-choice and typed answers, and automatically advances after feedback.
- [ ] Arbitrary code is never executed by the visualizer or explainer.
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
