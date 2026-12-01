import {
  courseTracks,
  pythonModules,
  type CourseStage,
  type CourseTrack,
} from "../../../../lib/curriculum";
import {
  isPersonalizedLearningPath,
  learningStyles,
  studyTimeOptions,
  type LearningStyle,
  type StudyHours,
} from "../../../../lib/learner-plan";
import {
  GeminiApiError,
  generateGeminiText,
  type GeminiJsonSchema,
} from "../../../../lib/gemini";

type PathPreferences = {
  experience: CourseStage;
  goal: CourseTrack;
  weeklyHours: StudyHours;
  learningStyle: LearningStyle;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readPreferences(value: unknown): PathPreferences | null {
  if (!isRecord(value)) return null;

  const goal = courseTracks.find((track) => track.id === value.goal);
  const style = learningStyles.find((item) => item.id === value.learningStyle);
  const studyTime = studyTimeOptions.find(
    (item) => item.hours === value.weeklyHours,
  );
  const experience =
    value.experience === "Beginner" ||
    value.experience === "Intermediate" ||
    value.experience === "Advanced"
      ? value.experience
      : null;

  if (!goal || !style || !studyTime || !experience) return null;
  return {
    experience,
    goal: goal.id,
    weeklyHours: studyTime.hours,
    learningStyle: style.id,
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (rawBody.length > 6000) {
    return Response.json({ error: "The profile details are too large." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Send valid JSON profile details." }, { status: 400 });
  }

  if (!isRecord(payload)) {
    return Response.json({ error: "Send valid profile details." }, { status: 400 });
  }

  const preferences = readPreferences(payload.profile);
  if (!preferences) {
    return Response.json({ error: "Complete each learning preference first." }, { status: 400 });
  }

  const selectedStyle = learningStyles.find(
    (style) => style.id === preferences.learningStyle,
  );
  const availableTopics = pythonModules
    .filter(
      (module) =>
        module.track === "core" || module.track === preferences.goal,
    )
    .flatMap((module) =>
      module.topics.map((topic) => ({
        id: topic.id,
        title: topic.title,
        stage: topic.stage,
        track: module.track,
      })),
    );
  const allowedTopicIds = new Set(availableTopics.map((topic) => topic.id));
  const responseJsonSchema: GeminiJsonSchema = {
    type: "object",
    properties: {
      title: { type: "string" },
      summary: { type: "string" },
      steps: {
        type: "array",
        items: {
          type: "object",
          properties: {
            topicId: {
              type: "string",
              enum: Array.from(allowedTopicIds),
            },
            reason: { type: "string" },
          },
          required: ["topicId", "reason"],
        },
      },
    },
    required: ["title", "summary", "steps"],
  };

  try {
    const output = await generateGeminiText({
      instructions:
        "You are LogicForge's Python learning-path planner. Build a realistic, " +
        "encouraging path for the learner from the provided topic catalog only. " +
        "Return exactly the requested JSON structure with exactly 8 unique steps. " +
        "Copy every topicId verbatim from a catalog id; never use a topic title. " +
        "Order prerequisites " +
        "before dependent topics. Adapt the order and reasons to the learner's " +
        "experience, goal, weekly study time, and preferred learning style. Include " +
        "core foundations when useful, then emphasize the selected goal track. " +
        "Do not invent topic IDs, ask for personal information, or claim the learner " +
        "has completed anything. Return a short title, a helpful summary, and one " +
        "short reason for each selected topic.",
      turns: [{
        role: "user",
        text: JSON.stringify({
          experience: preferences.experience,
          goal: courseTracks.find((track) => track.id === preferences.goal)?.label,
          weeklyHours: preferences.weeklyHours,
          learningStyle: selectedStyle?.prompt,
          topicCatalog: availableTopics,
        }),
      }],
      maxOutputTokens: 1200,
      responseMimeType: "application/json",
      responseJsonSchema,
    });

    let generated: unknown;
    try {
      generated = JSON.parse(output);
    } catch {
      return Response.json(
        { error: "The AI returned an unreadable path. Please try again." },
        { status: 502 },
      );
    }

    if (
      !isPersonalizedLearningPath(generated) ||
      generated.steps.length !== 8 ||
      generated.steps.some((step) => !allowedTopicIds.has(step.topicId))
    ) {
      return Response.json(
        { error: "The AI returned an invalid course path. Please try again." },
        { status: 502 },
      );
    }

    return Response.json({ path: generated });
  } catch (error) {
    if (error instanceof GeminiApiError) {
      console.error("Gemini learning-path request failed.", {
        status: error.status,
      });
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
