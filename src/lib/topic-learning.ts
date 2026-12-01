export type TopicLearningCycle = {
  topicId: string;
  simpleExplanation: string;
  example: string;
  prediction: {
    question: string;
    code: string;
    options: string[];
    answer: string;
    hint: string;
    explanation: string;
  };
  practice: {
    question: string;
    exampleAnswer: string;
    acceptedAnswers: string[];
    hint: string;
    explanation: string;
  };
  review: {
    question: string;
    options: string[];
    answer: string;
    hint: string;
  };
};

export type TopicReviewProgress = {
  completedAt: number;
  reviewCount: number;
  nextReviewAt: number;
};

export type TopicReviewStore = Record<string, TopicReviewProgress>;

export const topicReviewStorageKey = "logicforge-topic-review-v1";

export const topicLearningCycles: TopicLearningCycle[] = [
  {
    topicId: "python-and-interpreter",
    simpleExplanation:
      "Python is a language for writing instructions. The interpreter reads those instructions and tells the computer what to do.",
    example: 'print("Hello, Python!")',
    prediction: {
      question: "What will this instruction show on the screen?",
      code: 'print("Hello, Python!")',
      options: ["Hello, Python!", 'print("Hello, Python!")', "Nothing"],
      answer: "Hello, Python!",
      hint: "print means “show this value on the screen.”",
      explanation: 'The interpreter runs print() and displays Hello, Python!',
    },
    practice: {
      question: "Write one Python line that displays the word Welcome.",
      exampleAnswer: 'print("Welcome")',
      acceptedAnswers: ['print("Welcome")', "print('Welcome')"],
      hint: "Use print() and put the word inside quotes.",
      explanation:
        "The print() instruction displays the text between its quotes.",
    },
    review: {
      question: "What does the Python interpreter do?",
      options: [
        "Reads Python instructions and runs them",
        "Only stores words",
        "Designs the computer screen",
      ],
      answer: "Reads Python instructions and runs them",
      hint: "It is the part that carries out your Python instructions.",
    },
  },
  {
    topicId: "print-and-input",
    simpleExplanation:
      "print() shows information. input() pauses and lets a person type an answer; you can save that answer in a variable.",
    example: 'name = input("Your name: ")\nprint("Hello,", name)',
    prediction: {
      question: "If name contains Ana, what will this line display?",
      code: 'name = "Ana"\nprint("Hello,", name)',
      options: ["Hello, Ana", "Hello, name", "Ana, Hello"],
      answer: "Hello, Ana",
      hint: "Python uses the value stored in name, not the letters in its variable name.",
      explanation:
        "print() displays the greeting and then the value Ana stored in name.",
    },
    practice: {
      question: "Write a line that asks for a name and saves the answer in name.",
      exampleAnswer: 'name = input("Your name: ")',
      acceptedAnswers: [
        'name = input("Your name: ")',
        "name = input('Your name: ')",
        'name=input("Your name: ")',
        "name=input('Your name: ')",
      ],
      hint: "Start with name =, then call input() with a short question.",
      explanation:
        "input() asks the question and returns the text the person types.",
    },
    review: {
      question: "What does input() do?",
      options: [
        "Waits for text from a person",
        "Prints a saved message",
        "Adds two numbers",
      ],
      answer: "Waits for text from a person",
      hint: "It lets someone type a response while the program is running.",
    },
  },
  {
    topicId: "variables-and-assignment",
    simpleExplanation:
      "A variable is a name for a value. Assignment puts a value under that name so your program can use or update it later.",
    example: "score = 4\nscore = score + 2\nprint(score)",
    prediction: {
      question: "What number will this code display?",
      code: "score = 4\nscore = score + 2\nprint(score)",
      options: ["4", "6", "42"],
      answer: "6",
      hint: "Start with score as 4, then add 2 to its current value.",
      explanation:
        "score starts at 4, becomes 6, and print() displays the updated value.",
    },
    practice: {
      question: "Write a line that increases score by 1.",
      exampleAnswer: "score = score + 1",
      acceptedAnswers: ["score = score + 1", "score += 1"],
      hint: "Set score to its current value plus 1.",
      explanation:
        "The new value is the old score plus one. Both accepted lines do that.",
    },
    review: {
      question: "If score is 4 and you add 2, what value does score hold?",
      options: ["2", "4", "6"],
      answer: "6",
      hint: "Add the update to the starting value: 4 + 2.",
    },
  },
];

const reviewIntervalsInDays = [1, 3, 7, 14, 30];
const millisecondsPerDay = 24 * 60 * 60 * 1000;
const supportedTopicIds = new Set(
  topicLearningCycles.map((cycle) => cycle.topicId),
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) <= 8.64e15
  );
}

export function isTopicReviewStore(value: unknown): value is TopicReviewStore {
  if (!isRecord(value)) return false;

  return Object.entries(value).every(([topicId, progress]) => {
    if (!supportedTopicIds.has(topicId) || !isRecord(progress)) return false;
    return (
      isTimestamp(progress.completedAt) &&
      typeof progress.reviewCount === "number" &&
      Number.isInteger(progress.reviewCount) &&
      Number(progress.reviewCount) >= 0 &&
      isTimestamp(progress.nextReviewAt)
    );
  });
}

export function normalizePracticeAnswer(answer: string) {
  return answer.trim().replace(/\s+/g, " ");
}

export function isAcceptedPracticeAnswer(
  answer: string,
  acceptedAnswers: string[],
) {
  const normalizedAnswer = normalizePracticeAnswer(answer);
  return acceptedAnswers.some(
    (acceptedAnswer) =>
      normalizePracticeAnswer(acceptedAnswer) === normalizedAnswer,
  );
}

export function getNextReviewAt(completedAt: number, reviewCount: number) {
  const intervalIndex = Math.min(reviewCount, reviewIntervalsInDays.length - 1);
  return completedAt + reviewIntervalsInDays[intervalIndex] * millisecondsPerDay;
}

export function isTopicReviewDue(
  progress: TopicReviewProgress,
  now: number,
) {
  return now >= progress.nextReviewAt;
}
