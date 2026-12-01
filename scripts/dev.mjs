import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const rootDirectory = path.resolve(scriptDirectory, "..");
const backendDirectory = path.join(rootDirectory, "backend");
const pythonExecutable = path.join(
  backendDirectory,
  ".venv",
  process.platform === "win32" ? "Scripts" : "bin",
  process.platform === "win32" ? "python.exe" : "python",
);
const nextCli = path.join(
  rootDirectory,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);
const healthUrl = "http://127.0.0.1:8000/health";
const children = [];
let stopping = false;

function stopChildren(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;

  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }

  setTimeout(() => process.exit(exitCode), 1000).unref();
}

function hasHealthyBackend() {
  return fetch(healthUrl, { signal: AbortSignal.timeout(1000) })
    .then((response) => response.ok)
    .catch(() => false);
}

function startBackend() {
  if (!existsSync(pythonExecutable)) {
    throw new Error(
      `Backend Python environment not found at ${pythonExecutable}. ` +
        "Create backend\\.venv and install backend\\requirements.txt first.",
    );
  }

  const child = spawn(
    pythonExecutable,
    [
      "-m",
      "uvicorn",
      "app.main:app",
      "--host",
      "127.0.0.1",
      "--port",
      "8000",
    ],
    { cwd: backendDirectory, stdio: "inherit" },
  );
  children.push(child);
  child.on("error", (error) => {
    console.error("Could not start FastAPI:", error.message);
    stopChildren(1);
  });
  child.on("exit", (code, signal) => {
    if (!stopping) {
      console.error(
        `FastAPI stopped unexpectedly (${signal || `exit code ${code}`}).`,
      );
      stopChildren(1);
    }
  });
  return child;
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function waitForBackend(child) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (stopping || child.exitCode !== null) {
      throw new Error("FastAPI exited before becoming ready.");
    }
    if (await hasHealthyBackend()) return;
    await wait(500);
  }
  throw new Error("FastAPI did not become healthy on 127.0.0.1:8000.");
}

async function main() {
  if (!existsSync(nextCli)) {
    throw new Error("Next.js is not installed. Run npm ci from the project root.");
  }

  if (await hasHealthyBackend()) {
    console.log("Using the FastAPI server already running on port 8000.");
  } else {
    const backend = startBackend();
    console.log("Starting FastAPI...");
    await waitForBackend(backend);
  }

  if (stopping) return;

  const frontend = spawn(
    process.execPath,
    [nextCli, "dev", ...process.argv.slice(2)],
    { cwd: rootDirectory, stdio: "inherit" },
  );
  children.push(frontend);
  frontend.on("error", (error) => {
    console.error("Could not start Next.js:", error.message);
    stopChildren(1);
  });
  frontend.on("exit", (code, signal) => {
    if (!stopping) stopChildren(code ?? (signal ? 1 : 0));
  });
}

process.on("SIGINT", () => stopChildren(130));
process.on("SIGTERM", () => stopChildren(143));

main().catch((error) => {
  console.error(error.message);
  stopChildren(1);
});
