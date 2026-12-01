import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/ai/learning-path/route";

test("learning-path API rejects malformed JSON", async () => {
  const response = await POST(
    new Request("http://localhost/api/ai/learning-path", {
      method: "POST",
      body: "{",
    }),
  );

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Send valid JSON profile details.",
  });
});

test("learning-path API rejects unsupported profile values", async () => {
  const response = await POST(
    new Request("http://localhost/api/ai/learning-path", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile: {
          experience: "Expert",
          goal: "automation",
          weeklyHours: 4,
          learningStyle: "examples",
        },
      }),
    }),
  );

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Complete each learning preference first.",
  });
});

test("learning-path API returns eight validated Gemini topics", async () => {
  const currentKey = process.env.GEMINI_API_KEY;
  const currentModel = process.env.GEMINI_MODEL;
  const currentFetch = global.fetch;
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.GEMINI_MODEL = "gemini-test-model";
  const steps = [
    "python-and-interpreter",
    "scripts-and-repl",
    "syntax-and-indentation",
    "comments-and-readable-code",
    "print-and-input",
    "variables-and-assignment",
    "numbers-and-arithmetic",
    "strings",
  ].map((topicId) => ({ topicId, reason: "Build this Python foundation." }));
  global.fetch = async (_input, init) => {
    const requestBody = JSON.parse(String(init?.body));
    const schema = requestBody.generationConfig.responseJsonSchema;
    assert.equal(requestBody.generationConfig.responseMimeType, "application/json");
    assert.deepEqual(schema.required, ["title", "summary", "steps"]);
    assert.ok(
      schema.properties.steps.items.properties.topicId.enum.includes(
        "python-and-interpreter",
      ),
    );
    assert.equal(
      schema.properties.steps.items.properties.topicId.enum.includes(
        "automation-planning",
      ),
      false,
    );
    return new Response(
      JSON.stringify({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                title: "Python foundations",
                summary: "Build core Python skills.",
                steps,
              }),
            }],
          },
        }],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const response = await POST(
      new Request("http://localhost/api/ai/learning-path", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            experience: "Beginner",
            goal: "core",
            weeklyHours: 4,
            learningStyle: "examples",
          },
        }),
      }),
    );

    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.path.steps.length, 8);
    assert.equal(result.path.steps[0].topicId, "python-and-interpreter");
  } finally {
    global.fetch = currentFetch;
    if (currentKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = currentKey;
    if (currentModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = currentModel;
  }
});

test("learning-path API clearly reports an unset Gemini API key", async () => {
  const currentKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "";

  try {
    const response = await POST(
      new Request("http://localhost/api/ai/learning-path", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            experience: "Beginner",
            goal: "automation",
            weeklyHours: 4,
            learningStyle: "examples",
          },
        }),
      }),
    );

    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /GEMINI_API_KEY/);
  } finally {
    if (currentKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = currentKey;
  }
});
