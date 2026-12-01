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

test("AI tutor sends the topic and conversation to Gemini", async () => {
  const currentKey = process.env.GEMINI_API_KEY;
  const currentModel = process.env.GEMINI_MODEL;
  const currentFetch = global.fetch;
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.GEMINI_MODEL = "gemini-test-model";
  global.fetch = async (input, init) => {
    assert.match(String(input), /models\/gemini-test-model:generateContent$/);
    assert.equal(new Headers(init?.headers).get("x-goog-api-key"), "test-gemini-key");
    const requestBody: {
      systemInstruction: { parts: { text: string }[] };
      contents: { parts: { text: string }[] }[];
      generationConfig: { maxOutputTokens: number };
    } = JSON.parse(String(init?.body));
    const conversation = requestBody.contents
      .flatMap((turn) => turn.parts.map((part) => part.text))
      .join("\n");
    const instructions = requestBody.systemInstruction.parts[0].text;
    assert.match(conversation, /Explain an interpreter/);
    assert.match(instructions, /no coding experience/i);
    assert.match(instructions, /patient, encouraging/i);
    assert.match(instructions, /under 130 words/);
    assert.match(instructions, /helpful hint/i);
    assert.match(instructions, /another try before revealing/i);
    assert.equal(requestBody.generationConfig.maxOutputTokens, 300);
    return new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: "An interpreter runs code." }] } }],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const response = await POST(
      new Request("http://localhost/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: "python-and-interpreter",
          question: "Explain an interpreter.",
        }),
      }),
    );

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      answer: "An interpreter runs code.",
    });
  } finally {
    global.fetch = currentFetch;
    if (currentKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = currentKey;
    if (currentModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = currentModel;
  }
});

test("AI tutor clearly reports an unset Gemini API key", async () => {
  const currentKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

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
    assert.match((await response.json()).error, /GEMINI_API_KEY/);
  } finally {
    if (currentKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = currentKey;
  }
});

test("AI tutor reports Gemini free-tier limits clearly", async () => {
  const currentKey = process.env.GEMINI_API_KEY;
  const currentFetch = global.fetch;
  process.env.GEMINI_API_KEY = "test-gemini-key";
  global.fetch = async () =>
    new Response(JSON.stringify({ error: { message: "rate limited" } }), {
      status: 429,
      headers: { "Content-Type": "application/json" },
    });

  try {
    const response = await POST(
      new Request("http://localhost/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: "python-and-interpreter",
          question: "Explain an interpreter.",
        }),
      }),
    );

    assert.equal(response.status, 429);
    assert.match((await response.json()).error, /free quota or request limit/i);
  } finally {
    global.fetch = currentFetch;
    if (currentKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = currentKey;
  }
});
