import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const projectRoot = process.cwd();
const outputDirectory = mkdtempSync(join(tmpdir(), "logicforge-tests-"));
const typeScriptCompiler = join(
  projectRoot,
  "node_modules",
  "typescript",
  "bin",
  "tsc",
);
const sourceFiles = [
  "src/lib/learning.ts",
  "src/lib/github.ts",
  "src/lib/curriculum.ts",
  "src/lib/learner-plan.ts",
  "src/lib/gemini.ts",
  "src/lib/topic-learning.ts",
  "src/app/api/ai/tutor/route.ts",
  "src/app/api/ai/learning-path/route.ts",
  "tests/learning.test.ts",
  "tests/github.test.ts",
  "tests/ai-tutor.test.ts",
  "tests/learning-path.test.ts",
  "tests/topic-learning.test.ts",
];
const testFiles = [
  "learning.test.js",
  "github.test.js",
  "ai-tutor.test.js",
  "learning-path.test.js",
  "topic-learning.test.js",
].map((file) => join(outputDirectory, "tests", file));

function runNode(args) {
  const result = spawnSync(process.execPath, args, {
    cwd: projectRoot,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

try {
  const compileStatus = runNode([
    typeScriptCompiler,
    "--module",
    "commonjs",
    "--target",
    "es2022",
    "--moduleResolution",
    "node",
    "--esModuleInterop",
    "--skipLibCheck",
    "--types",
    "node",
    "--outDir",
    outputDirectory,
    ...sourceFiles,
  ]);
  process.exitCode =
    compileStatus === 0
      ? runNode(["--test", ...testFiles])
      : compileStatus;
} finally {
  rmSync(outputDirectory, { recursive: true, force: true });
}
