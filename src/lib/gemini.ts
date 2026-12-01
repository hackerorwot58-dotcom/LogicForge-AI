export type GeminiTurn = {
  role: "user" | "model";
  text: string;
};

export type GeminiJsonSchema = {
  type: "object" | "array" | "string";
  properties?: Record<string, GeminiJsonSchema>;
  items?: GeminiJsonSchema;
  required?: string[];
  enum?: string[];
};

type GeminiRequest = {
  instructions: string;
  turns: GeminiTurn[];
  maxOutputTokens: number;
  responseMimeType?: "application/json";
  responseJsonSchema?: GeminiJsonSchema;
};

export class GeminiApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "GeminiApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isTextPart(value: unknown): value is { text: string } {
  return isRecord(value) && typeof value.text === "string";
}

function getResponseText(value: unknown): string {
  if (!isRecord(value) || !Array.isArray(value.candidates)) return "";
  const candidate = value.candidates[0];
  if (!isRecord(candidate) || !isRecord(candidate.content)) return "";
  if (!Array.isArray(candidate.content.parts)) return "";

  return candidate.content.parts
    .filter(isTextPart)
    .map((part) => part.text)
    .join("")
    .trim();
}

export async function generateGeminiText({
  instructions,
  turns,
  maxOutputTokens,
  responseMimeType,
  responseJsonSchema,
}: GeminiRequest): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiApiError(
      "Create a free Gemini key at https://aistudio.google.com/apikey, add GEMINI_API_KEY to .env.local, and restart the app.",
      503,
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  let response: Response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: instructions }],
          },
          contents: turns.map((turn) => ({
            role: turn.role,
            parts: [{ text: turn.text }],
          })),
          generationConfig: {
            maxOutputTokens,
            ...(responseMimeType ? { responseMimeType } : {}),
            ...(responseJsonSchema ? { responseJsonSchema } : {}),
          },
        }),
        signal: AbortSignal.timeout(30000),
      },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new GeminiApiError("Gemini took too long to respond. Try again.", 504);
    }
    if (error instanceof TypeError) {
      throw new GeminiApiError(
        "Could not connect to Gemini. Check your internet connection and try again.",
        502,
      );
    }
    throw error;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new GeminiApiError("Gemini returned an unreadable response.", 502);
  }

  if (!response.ok) {
    console.error("Gemini API request failed.", {
      status: response.status,
      requestId: response.headers.get("x-goog-request-id"),
    });
    if (response.status === 429) {
      throw new GeminiApiError(
        "Gemini's free quota or request limit was reached. Wait and try again.",
        429,
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new GeminiApiError(
        "Gemini rejected the API key or access. Check your Google AI Studio settings.",
        503,
      );
    }
    if (response.status === 404) {
      throw new GeminiApiError(
        "The configured Gemini model was not found. Check GEMINI_MODEL.",
        503,
      );
    }
    throw new GeminiApiError(
      "Gemini could not complete the request. Try again later.",
      response.status >= 500 ? 503 : 502,
    );
  }

  const text = getResponseText(payload);
  if (!text) {
    throw new GeminiApiError("Gemini returned no text. Please try again.", 502);
  }
  return text;
}
