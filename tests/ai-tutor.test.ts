import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/ai/tutor/route";

test("AI tutor rejects malformed JSON", async () => {
  const response = await POST(
    new Request("http://localhost/api/ai/tutor", {
      method: "POST",
      body: "{",
    }),
  );

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Send a valid JSON request.",
  });
});

test("AI tutor rejects unknown course topics", async () => {
  const response = await POST(
    new Request("http://localhost/api/ai/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId: "unknown", question: "Explain this." }),
    }),
  );

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Choose a valid Python course topic.",
  });
});

test("AI tutor clearly reports an unset API key", async () => {
  const currentKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;

  try {
    const response = await POST(
      new Request("http://localhost/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: "python-and-interpreter",
          question: "What is an interpreter?",
        }),
      }),
    );

    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /OPENAI_API_KEY/);
  } finally {
    if (currentKey === undefined) {
      delete process.env.OPENAI_API_KEY;
    } else {
      process.env.OPENAI_API_KEY = currentKey;
    }
  }
});
