# LogicForge AI - Simple Project Guide

This guide explains what the project does, how its main parts work together,
what the important files are for, and why the project uses its tools.

It explains each important file and feature. It does not repeat every line of
source code, because that would make the guide hard to use and easy to make
out of date.

## 1. What is LogicForge AI?

LogicForge AI is a learning website for Python. It has a course catalog with
beginner, intermediate, and advanced topics, plus practical automation, data,
and web/API tracks. A learner can also ask an OpenAI-powered tutor questions
about a selected course topic.

The project is a prototype. The AI tutor needs an OpenAI API key set on the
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
| OpenAI API | Gives answers in the Python Course tutor. | The tutor can explain many course topics instead of using only fixed answers. |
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
                    +-- OpenAI Responses API
```

By default, the website saves progress in the browser. If
`NEXT_PUBLIC_LOGICFORGE_API_URL` is set, the website can send learning data to
the FastAPI backend. If the backend is not set up or cannot be reached, the
website keeps a browser copy and shows a sync error.

For AI tutor questions, the browser sends the selected topic, recent chat, and
question to the Next.js server route. That route adds topic details, checks the
input, and calls OpenAI using the private `OPENAI_API_KEY`. The key is not sent
to the browser. The route sets `store: false` and does not provide a tool to
run code. Questions are still sent to OpenAI, so do not include passwords or
private information. OpenAI API use may cost money.

The backend uses one fixed demo learner without login. It is not ready to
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
  GitHub, Recall & Consistency, My Progress, and Level Selection screens.
- `src/app/python-course.tsx` - The course catalog, filters, selected topic,
  and AI tutor chat interface.
- `src/app/layout.tsx` - Shared page layout, fonts, and browser page
  information. It avoids repeating the same page setup on every screen.
- `src/app/globals.css` - Website-wide styles, colors, themes, layouts, and
  focus styles.
- `src/app/github-workspace.tsx` - The screen for browsing public GitHub
  repositories and using optional sign-in.

### `src/app/api/ai/tutor/` - Server-side AI tutor route

- `src/app/api/ai/tutor/route.ts` - Checks tutor questions, adds the selected
  course topic as context, and calls OpenAI. The secret key stays on the
  server. The route does not execute learner code.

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

### `public/` - Static images

This folder holds static files such as images and icons that the website can
show.

### Important files in the project root

- `package.json` - Lists website packages and commands such as `dev`, `build`,
  `start`, and `lint`.
- `package-lock.json` - Locks the exact npm package versions. `npm ci` uses it
  to install the same package versions again.
- `next.config.ts` - Next.js settings, including the CSS and Turbopack setup.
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
`http://localhost:8000/docs`.

The backend only accepts known event types, such as study, prediction,
application, explanation, recall, assessment, and challenge. It blocks recall
before study and prevents activating locked levels.

## 7. Environment settings and secrets

### Frontend settings in `.env.local`

- `NEXT_PUBLIC_LOGICFORGE_API_URL` - Optional backend URL, for example
  `http://localhost:8000`. Because it starts with `NEXT_PUBLIC_`, it is visible
  to the browser. Do not put a secret here.
- `GITHUB_CLIENT_ID` - GitHub OAuth app ID.
- `GITHUB_CLIENT_SECRET` - GitHub OAuth secret. Keep this on the server.
- `GITHUB_REDIRECT_URI` - URL GitHub returns to after sign-in.
- `GITHUB_SESSION_SECRET` - Secret used to encrypt the sign-in session cookie.
- `OPENAI_API_KEY` - Private OpenAI API key used only by the tutor server
  route. Never add a `NEXT_PUBLIC_` prefix or put a real key in Git.
- `OPENAI_MODEL` - Optional OpenAI model name. The default is `gpt-5.5`; use a
  model that is available to your API account.

The callback URL in GitHub settings must match `GITHUB_REDIRECT_URI`.
Get an OpenAI API key from
`https://platform.openai.com/api-keys`. API use may be billed separately.
Questions are sent to OpenAI; do not include private information.

### Backend settings

- `DATABASE_URL` - Optional database connection string. If missing, the
  backend uses `backend/data/logicforge.db`.
- `FRONTEND_ORIGINS` - Optional list of website addresses allowed to call the
  backend from a browser.

Do not upload `.env.local`, passwords, OAuth secrets, database passwords, or
session secrets. The `.env.example` file is a template, not a place for real
credentials.

## 8. Run the project on Windows

### Run the website

Open PowerShell and run:

```powershell
Set-Location E:\LogicForge-AI
npm ci
npm run dev
```

Open `http://localhost:3000` in a browser. Keep the terminal open while using
the website.

### Run the optional backend

Open a second PowerShell terminal:

```powershell
Set-Location E:\LogicForge-AI\backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

To connect the website to the backend, copy `.env.example` to `.env.local`, set
`NEXT_PUBLIC_LOGICFORGE_API_URL=http://localhost:8000`, and restart the
frontend. To use the tutor, add your own `OPENAI_API_KEY` to `.env.local` and
restart the frontend. The application reports a clear message when the key is
missing.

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
- The AI tutor needs an OpenAI API key and a working internet connection.
- The demo has no login or AI request rate limit. Do not expose it publicly
  with an unrestricted API key.
- AI answers can be incorrect and should be checked.
- It does not run arbitrary Python code.
- The visualizer supports one fixed loop example.
- The explainer only supports its prepared loop example.
- The UVE rules are a prototype, not a proven way to measure mastery.
- A production service would need user accounts, database migrations, system
  monitoring, and a reviewed security design.
