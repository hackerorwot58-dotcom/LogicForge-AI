# LogicForge AI - Simple Project Guide

This guide explains what the project does, how its main parts work together,
what the important files are for, and why the project uses its tools.

It explains each important file and feature. It does not repeat every line of
source code, because that would make the guide hard to use and easy to make
out of date.

## 1. What is LogicForge AI?

LogicForge AI is a learning website for Python. It has a course catalog with
beginner, intermediate, and advanced topics, plus practical automation, data,
and web/API tracks. A learner can also ask a Google Gemini-powered tutor
questions about a selected course topic.

The project is a prototype. The AI features need a Gemini API key set on the
server. It does not run code written by learners.

## 2. Why does the project use these tools?

| Tool | What it does here | Why it is used |
| --- | --- | --- |
| Next.js | Runs the website and its pages. | It provides page routing and server-side API routes. |
| React | Builds the website screens and interactive parts. | It updates the screen when a learner clicks or answers. |
| TypeScript | Adds types to the frontend code. | Types help catch some mistakes while writing code. |
| Tailwind CSS and CSS | Style the website. | They control layouts, colors, themes, and responsive design. |
| Python | Runs the backend code. | It is used for the learning API and its rules. |
| FastAPI | Provides the backend web API. | It checks requests and creates API documentation. |
| SQLAlchemy | Connects Python code to the database. | It lets the backend save and read data using Python models. |
| SQLite | Stores local backend data by default. | It works without setting up a separate database server. |
| PostgreSQL | Optional database for a larger setup. | It can be used instead of the local SQLite database. |
| Browser localStorage | Saves progress in the browser. | Progress can remain after a refresh, even without the backend. |
| Google Gemini API | Answers tutor questions and plans learning paths. | It provides AI help using a free tier with usage limits. |
| Google Gemini path planner | Selects course topics based on the learner's preferences. | Learners get a recommended next step that matches their goal and study style. |
| Node test runner and pytest | Run automated tests. | They check that learning rules and API rules keep working. |

## 3. How do the parts work together?

```text
Learner's browser
    |
    +-- Website screens: src/app/
    |       |
    |       +-- Learning rules: src/lib/learning.ts
    |       +-- Course topics: src/lib/curriculum.ts
    |       +-- Browser progress: src/lib/learning-store.ts
    |       +-- Optional backend connection: src/lib/learning-api.ts
    |                       |
    |                       +-- FastAPI: backend/app/main.py
    |                               |
    |                               +-- Learning rules: backend/app/uve.py
    |                               +-- Database models and connection
    |
    +-- GitHub workspace screen
            |
            +-- Next.js GitHub routes: src/app/api/github/
                    |
                    +-- GitHub public API and optional sign-in

    Python Course tutor
            |
            +-- Next.js server route: src/app/api/ai/tutor/route.ts
                    |
                    +-- Google Gemini API

    First-visit profile
            |
            +-- Nickname and generated path: browser localStorage
            |
            +-- Learning preferences: Next.js route: src/app/api/ai/learning-path/route.ts
                    |
                    +-- Existing course topic catalog: src/lib/curriculum.ts
                    +-- Google Gemini API
```

By default, the website saves a local copy of progress in the browser. During
local development, `npm run dev` starts FastAPI before the Next.js website and
stops both together. The startup script reuses a healthy API already running on
port 8000. If FastAPI is not installed or cannot start, the command reports the
problem instead of silently starting with sync unavailable.

For AI tutor questions, the browser sends the selected topic, recent chat, and
question to the Next.js server route. That route adds topic details, checks the
input, and calls Google Gemini using the private `GEMINI_API_KEY`. The key is
not sent to the browser. The route does not provide a tool to run code.
Questions are sent to Google. Google says free-tier prompts may be used to
improve its products, so do not include passwords or private information.

The **Learn** screen shows the learner's eight Gemini-selected topics in order.
The first three Python topics have an interactive cycle: read a simple
explanation, predict what code will do, try a short code task, and get feedback
with a hint before an answer example. Completing a cycle marks that path topic
complete and saves a memory-check date in this browser. Successful reviews are
scheduled 1, 3, 7, 14, then 30 days apart. They appear when the learner returns;
they are not notifications and do not sync across devices. Other topics can use
**Teach me this topic**, which asks the tutor to assume no coding experience
and explain the idea in friendly everyday language. The course catalog remains
available separately in **Python Course**.

**Settings** shows the saved learning preferences and whether FastAPI progress
sync is connected. Learners can edit their preferences or retry the progress
connection. The learning path itself remains in browser storage.

On the first visit, the learner chooses an optional nickname, current Python
experience, course goal, study time, and preferred learning style. The
nickname stays in this browser and is not sent to Google. The server path
route receives only the learning preferences and returns an ordered list of
known course topic IDs. The browser saves the profile, path, and completed
path topics in localStorage. They do not sync to FastAPI or other devices.

The tutor assumes the learner has no coding background. After a check question,
it should respond kindly, offer a hint before revealing the answer, and wait
for the learner to choose when to continue.

The backend uses one fixed demo learner without login. Settings identifies this
as shared demo progress; it is not private per-user storage and is not ready to
support many real users.

## 4. How does learning progress work?

The project uses simple rules called the **Understanding Verification Engine
(UVE)**. The rules look at learning evidence and set a topic state:

1. Studying a lesson records `studied`. Studying alone does not prove
   understanding.
2. A correct prediction and a successful application or explanation can
   record `understood`.
3. A successful recall can record `retained`.
4. An incorrect recall can mark the topic as `needs revision`.
5. Level 2 unlocks after the required Level 1 learning and assessment.
6. Level 3 unlocks after the Level 2 challenge and assessment.

The progress screen shows the evidence behind the learner's state. These rules
are for a prototype; they are not a scientifically tested mastery score.

### The fixed loop example

```python
x = 5
for i in range(3):
    x = x + 2
    print(x)
```

The value of `x` changes from `5` to `7`, `9`, and `11`. The printed values are
`7`, `9`, and `11`. The visualizer steps through prepared frames. It does not
run Python.

## 5. Important folders and files

### `src/app/` - The active website

Next.js uses `src/app/` for the real website pages. There is no root `app/`
folder in this project.

- `src/app/page.tsx` - The main app screen and navigation. It contains the
  Dashboard, Learn, Python Course, Logic Builder, Code Laboratory, Practice,
  GitHub, Recall & Consistency, My Progress, Level Selection, and Settings
  screens.
- `src/app/python-course.tsx` - The course catalog, filters, selected topic,
  AI tutor chat interface, and guided lesson prompt.
- `src/app/learner-onboarding.tsx` - The required first-visit form and
  personalized path generation flow.
- `src/app/personalized-dashboard.tsx` - The redesigned dashboard, next lesson,
  path overview, and completion progress.
- `src/app/layout.tsx` - Shared page layout, fonts, and browser page
  information. It avoids repeating the same page setup on every screen.
- `src/app/globals.css` - Website-wide styles, colors, themes, layouts, and
  focus styles.
- `src/app/github-workspace.tsx` - The screen for browsing public GitHub
  repositories and using optional sign-in.

### `src/app/api/ai/tutor/` - Server-side AI tutor route

- `src/app/api/ai/tutor/route.ts` - Checks tutor questions, adds the selected
  course topic as context, and calls Google Gemini. The secret key stays on the
  server. The route does not execute learner code.

### `src/app/api/ai/learning-path/` - Server-side path generation route

- `src/app/api/ai/learning-path/route.ts` - Checks the learner's course
  preferences and asks Google Gemini to select eight ordered topics from the existing
  course catalog. The route validates the returned topic IDs.

### `src/app/api/github/` - Website server routes for GitHub

These routes handle GitHub requests on the server side. This helps keep OAuth
secrets out of the browser code.

- `src/app/api/github/auth/start/route.ts` - Starts GitHub sign-in.
- `src/app/api/github/callback/route.ts` - Checks GitHub's sign-in response and
  creates an encrypted session cookie.
- `src/app/api/github/logout/route.ts` - Clears the sign-in cookie.
- `src/app/api/github/session/route.ts` - Checks whether a GitHub session
  exists.
- `src/app/api/github/repositories/route.ts` - Checks repository input and
  loads public repository information, files, and README text.

Public repositories can be browsed without signing in. GitHub sign-in does not
allow private repository access or writing to repositories.

### `src/lib/` - Shared website logic

- `src/lib/learning.ts` - Learning data, TypeScript types, practice questions,
  answer checks, trace frames, learning states, and level rules. Keeping these
  rules outside the screen makes them easier to test.
- `src/lib/learning-store.ts` - Loads and saves browser progress, updates the
  screen when progress changes, and connects learning actions to the backend
  when it is configured.
- `src/lib/learning-api.ts` - Sends requests to the backend and checks the
  backend's responses before using them.
- `src/lib/github.ts` - GitHub sign-in settings, repository input checks,
  OAuth state checks, and session-cookie helpers.
- `src/lib/curriculum.ts` - Course tracks, modules, topics, learning goals,
  examples, and topic lookup.
- `src/lib/learner-plan.ts` - Learner profile and generated path types,
  preference options, and path validation shared by browser and server code.
- `src/lib/learner-plan-store.ts` - Browser-only hook and localStorage
  persistence for the saved profile, path, and completion progress.
- `src/lib/topic-learning.ts`, `src/lib/topic-learning-store.ts`, and
  `src/app/topic-learning-cycle.tsx` - Curated beginner lesson cycles,
  code-answer checks, and browser-local review schedule.

### `backend/app/` - The Python backend

- `backend/app/main.py` - Creates the FastAPI app, sets up startup tasks,
  creates the demo learner, and defines API routes.
- `backend/app/database.py` - Reads database settings, creates database
  connections and sessions, and creates the tables.
- `backend/app/models.py` - Defines the database tables for learners, topics,
  progress, levels, and evidence events.
- `backend/app/uve.py` - Calculates topic states and checks level unlock rules.
- `backend/app/__init__.py` - Marks `app` as a Python package so it can be
  imported.
- `backend/requirements.txt` - Lists the Python packages needed by the backend
  and its tests.
- `backend/tests/test_uve_api.py` - Tests evidence rules, recall restrictions,
  and level unlock checks.
- `backend/data/` - Holds the local SQLite database created when the backend
  runs. Git ignores this local data.

### `tests/` - Website logic tests

- `tests/learning.test.ts` - Tests learning states, practice answers, trace
  data, level rules, and course topic coverage.
- `tests/github.test.ts` - Tests GitHub repository input and session helpers.
- `tests/ai-tutor.test.ts` - Tests tutor input errors and missing-key behavior.
- `tests/learning-path.test.ts` - Tests path API input checks and missing-key behavior.

### `public/` - Static images

This folder holds static files such as images and icons that the website can
show.

### Important files in the project root

- `package.json` - Lists website packages and commands such as `dev`, `build`,
  `start`, and `lint`.
- `package-lock.json` - Locks the exact npm package versions. `npm ci` uses it
  to install the same package versions again.
- `next.config.ts` - Next.js settings, including the CSS and Turbopack setup.
- `render.yaml` - Render setup for a frontend-only demo. It asks for the Gemini
  key as a private environment value and does not deploy the FastAPI backend.
- `tsconfig.json` - TypeScript settings. The `@/*` shortcut points to `src/*`.
- `eslint.config.mjs` - Rules used by the code linter.
- `.gitignore` - Tells Git not to upload generated files, installed packages,
  local environments, and local database data.
- `.env.example` - Shows example environment variable names. It should not
  contain real passwords or keys.
- `README.md` - Short project introduction and quick setup instructions.
- `AGENTS.md` - Instructions for coding assistants. The website does not run
  this file.

The root also has `page.tsx`, `layout.tsx`, and `globals.css`. These are old
starter files, not the active website files. Make website changes in
`src/app/`. The root `favicon.ico` is also not a replacement for an icon in
the active `src/app/` folder.

There is a local `backend/.env.example` file, but it has not been committed to
GitHub. Keep examples limited to placeholder values.

## 6. Backend API routes

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/health` | Checks whether the backend is running. |
| `GET` | `/api/v1/demo` | Returns the demo learner and progress. |
| `GET` | `/api/v1/learners/{learner_id}/progress` | Returns a learner's progress. |
| `POST` | `/api/v1/learners/{learner_id}/topics/{topic_id}/evidence` | Saves a supported learning event. |
| `POST` | `/api/v1/learners/{learner_id}/levels/{level}/activate` | Activates an unlocked level. |
| `GET` | `/api/v1/topics/{topic_id}/trace` | Returns the fixed loop trace. |

When the backend is running, its interactive API page is at
`http://127.0.0.1:8000/docs`.

The backend only accepts known event types, such as study, prediction,
application, explanation, recall, assessment, and challenge. It blocks recall
before study and prevents activating locked levels.

## 7. Environment settings and secrets

### Frontend settings in `.env.local`

- `NEXT_PUBLIC_LOGICFORGE_API_URL` - Optional backend URL, for example
  `http://127.0.0.1:8000`. Because it starts with `NEXT_PUBLIC_`, it is visible
  to the browser. Do not put a secret here.
- `GITHUB_CLIENT_ID` - GitHub OAuth app ID.
- `GITHUB_CLIENT_SECRET` - GitHub OAuth secret. Keep this on the server.
- `GITHUB_REDIRECT_URI` - URL GitHub returns to after sign-in.
- `GITHUB_SESSION_SECRET` - Secret used to encrypt the sign-in session cookie.
- `GEMINI_API_KEY` - Private Google Gemini API key used only by server-side AI
  routes for tutoring and path generation. Never add a `NEXT_PUBLIC_` prefix
  or put a real key in Git.
- `GEMINI_MODEL` - Optional Gemini model name. The default is
  `gemini-3.5-flash-lite`.
- Render reads `GEMINI_API_KEY` and `GEMINI_MODEL` from the web service
  environment. Add the key through Render's private settings, never to the
  deployment file.

The callback URL in GitHub settings must match `GITHUB_REDIRECT_URI`.
Create a Gemini API key at `https://aistudio.google.com/apikey`. The free tier
has quotas, and Google may use free-tier prompts to improve its products.
Questions are sent to Google; do not include private information.

### Backend settings

- `DATABASE_URL` - Optional database connection string. If missing, the
  backend uses `backend/data/logicforge.db`.
- `FRONTEND_ORIGINS` - Optional list of website addresses allowed to call the
  backend from a browser.

Do not upload `.env.local`, passwords, OAuth secrets, database passwords, or
session secrets. The `.env.example` file is a template, not a place for real
credentials.

The Render blueprint deploys only the Next.js frontend. Learning-path data
stays in browser storage, and FastAPI sync remains off until the backend is
deployed separately. Treat this as a demo only: the app has no user accounts
or shared AI usage limits, and the optional backend has one shared demo
learner. Do not expose it publicly as a production service.

## 8. Run the project on Windows

### Run the website and backend

Open PowerShell and run:

```powershell
Set-Location E:\LogicForge-AI
Set-Location backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Set-Location ..
npm ci
npm run dev
```

The first setup creates the backend environment and installs its dependencies.
Afterward, run `npm run dev` from the repository root; it starts both FastAPI
and Next.js and shuts them down together. Open `http://localhost:3000` and keep
the terminal open while using the website.

### Run the optional backend

Open a second PowerShell terminal:

```powershell
Set-Location E:\LogicForge-AI\backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

To connect the website to a separately hosted backend, set
`NEXT_PUBLIC_LOGICFORGE_API_URL` to that backend's URL and restart the
frontend. The local `.env.example` uses `http://127.0.0.1:8000`. To use the AI
tutor and path planner, create a Gemini key in Google
AI Studio, add `GEMINI_API_KEY` to `.env.local`, and restart the frontend. The
application reports a clear message when the key is missing.

## 9. Run checks and tests

From the project root:

```powershell
npm run lint
npm run build
```

- `npm run lint` checks code style and common mistakes.
- `npm run build` checks that the website can be compiled.

Run backend tests from the `backend` folder:

```powershell
pytest
```

The README has the exact command for compiling and running the focused
TypeScript tests. Tests help check learning rules and course topic data.

## 10. Simple guide to code words and quotes

- Backticks, like `npm run dev`, mark a command, file name, URL, setting, or
  code name in this guide.
- `"some text"` or `'some text'` means a text value in code. JSON files such as
  `package.json` require double quotes.
- `&quot;` and `&apos;` are HTML-safe ways to show quote and apostrophe
  characters inside JSX text.
- `{learner_id}` in an API path is a placeholder. A real request uses an
  actual learner ID there.
- In code, `{ }` can mean a block or an object. Its meaning depends on the
  nearby code.
- `.env` files use `NAME=value` lines. They are not JSON files.
- `export` makes a TypeScript or JavaScript item available to other files.
- TypeScript types and Python type hints describe the kind of data code expects.
  They help readers and tools, but they do not replace all runtime checks.
- In Python, `@app.get(...)` and `@app.post(...)` connect a URL and HTTP method
  to a backend function.

## 11. Common file types

| File ending | What it is used for |
| --- | --- |
| `.tsx` | TypeScript code that can contain React screen markup. |
| `.ts` | TypeScript logic, types, and helper functions. |
| `.py` | Python backend code and tests. |
| `.css` | Website styles. |
| `.json` | Settings and package information. |
| `.mjs` | JavaScript module configuration, used by ESLint here. |
| `.md` | Readable documentation with headings, lists, and code examples. |
| `.ico` / `.svg` | Icon and vector image formats. |

## 12. What this prototype does not do

- It has one fixed demo learner, not real user accounts.
- The AI tutor and path planner need a Gemini API key and a working internet
  connection. Free-tier usage has quotas, and prompts may be used to improve
  Google's products.
- Learner profile, generated path, and path completion are saved only in the
  current browser; clearing its storage removes them.
- The demo has no login or AI request rate limit. Do not expose it publicly
  with an unrestricted API key.
- AI answers can be incorrect and should be checked.
- It does not run arbitrary Python code.
- The visualizer supports one fixed loop example.
- The explainer only supports its prepared loop example.
- The UVE rules are a prototype, not a proven way to measure mastery.
- A production service would need user accounts, database migrations, system
  monitoring, and a reviewed security design.
