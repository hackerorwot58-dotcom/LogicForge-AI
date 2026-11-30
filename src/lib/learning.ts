export type Level = 1 | 2 | 3;

export type LearningState =
  | "not studied"
  | "studied"
  | "understood"
  | "retained"
  | "needs revision";

export type LearningProgress = {
  studied: boolean;
  correctPredictions: number;
  successfulApplications: number;
  successfulExplanations?: number;
  recallAttempts: number;
  successfulRecall: boolean;
  needsRevision: boolean;
  levelOneAssessment: boolean;
  levelTwoChallenge: boolean;
  levelTwoAssessment: boolean;
  levelOneCompleted?: boolean;
  levelTwoCompleted?: boolean;
  levelTwoUnlocked?: boolean;
  levelThreeUnlocked?: boolean;
};

export type LearningStore = {
  activeLevel: Level;
  progress: LearningProgress;
};

export const initialProgress: LearningProgress = {
  studied: false,
  correctPredictions: 0,
  successfulApplications: 0,
  successfulExplanations: 0,
  recallAttempts: 0,
  successfulRecall: false,
  needsRevision: false,
  levelOneAssessment: false,
  levelTwoChallenge: false,
  levelTwoAssessment: false,
};

export const initialStore: LearningStore = {
  activeLevel: 1,
  progress: initialProgress,
};

export const traceFrames = [
  { line: 1, x: 5, i: null, output: [] as number[], label: "Start with x = 5" },
  { line: 2, x: 5, i: 0, output: [] as number[], label: "Iteration 1 begins" },
  { line: 3, x: 7, i: 0, output: [] as number[], label: "Add 2 to x" },
  { line: 4, x: 7, i: 0, output: [7], label: "Print 7" },
  { line: 2, x: 7, i: 1, output: [7], label: "Iteration 2 begins" },
  { line: 3, x: 9, i: 1, output: [7], label: "Add 2 to x" },
  { line: 4, x: 9, i: 1, output: [7, 9], label: "Print 9" },
  { line: 2, x: 9, i: 2, output: [7, 9], label: "Iteration 3 begins" },
  { line: 3, x: 11, i: 2, output: [7, 9], label: "Add 2 to x" },
  { line: 4, x: 11, i: 2, output: [7, 9, 11], label: "Print 11" },
  { line: 2, x: 11, i: null, output: [7, 9, 11], label: "Loop ends" },
];

export type PracticeQuestion = {
  kind: "prediction" | "missing-code" | "debugging" | "algorithm";
  prompt: string;
  code: string;
  options?: string[];
  answer: string;
  acceptedAnswers?: string[];
  hint: string;
  explanation: string;
};

export type PracticeQuestionSet = {
  title: string;
  description: string;
  questions: PracticeQuestion[];
};

export const practiceQuestionSets: PracticeQuestionSet[] = [
  {
    title: "Loop foundations",
    description: "Start with loop counts, indexes, and one-step updates.",
    questions: [
      {
        kind: "prediction",
        prompt: "What is the final value printed by this loop?",
        code: "x = 5\nfor i in range(3):\n    x = x + 2\n    print(x)",
        options: ["9", "11", "13"],
        answer: "11",
        hint: "Track x from 5, adding 2 once on each of the 3 turns.",
        explanation: "x moves 5 -> 7 -> 9 -> 11, so the final print is 11.",
      },
      {
        kind: "prediction",
        prompt: "How many times does the loop body run?",
        code: "for i in range(4):\n    print(i)",
        options: ["3", "4", "5"],
        answer: "4",
        hint: "range(4) gives the values 0, 1, 2, and 3.",
        explanation: "There are four values in range(4), so the body runs four times.",
      },
      {
        kind: "prediction",
        prompt: "Which values does i take?",
        code: "for i in range(3):\n    print(i)",
        options: ["0, 1, 2", "1, 2, 3", "0, 1, 2, 3"],
        answer: "0, 1, 2",
        hint: "range(3) starts at 0 and stops before 3.",
        explanation: "The loop index values are 0, 1, and 2.",
      },
      {
        kind: "prediction",
        prompt: "What is x after the loop finishes?",
        code: "x = 10\nfor i in range(2):\n    x = x - 3",
        options: ["4", "7", "10"],
        answer: "4",
        hint: "Subtract 3 on each of the two turns.",
        explanation: "x changes from 10 to 7, then from 7 to 4.",
      },
      {
        kind: "prediction",
        prompt: "What is the last value printed?",
        code: "for i in range(3):\n    print(i)",
        options: ["1", "2", "3"],
        answer: "2",
        hint: "The last index is one less than the range stop value.",
        explanation: "The loop prints 0, 1, and 2; its last value is 2.",
      },
    ],
  },
  {
    title: "Trace the values",
    description: "Follow a changing variable across several loop turns.",
    questions: [
      {
        kind: "prediction",
        prompt: "What is total after all four turns?",
        code: "total = 2\nfor i in range(4):\n    total = total + 3",
        options: ["11", "14", "15"],
        answer: "14",
        hint: "Start at 2 and add 3 four times.",
        explanation: "2 + (4 x 3) is 14.",
      },
      {
        kind: "prediction",
        prompt: "What is score after the loop?",
        code: "score = 1\nfor i in range(3):\n    score = score + 4",
        options: ["9", "12", "13"],
        answer: "13",
        hint: "There are three additions of 4, starting from 1.",
        explanation: "1 + (3 x 4) is 13.",
      },
      {
        kind: "prediction",
        prompt: "What value does x have at the end?",
        code: "x = 12\nfor i in range(4):\n    x = x - 2",
        options: ["4", "6", "8"],
        answer: "4",
        hint: "Subtract 2 four times from 12.",
        explanation: "12 -> 10 -> 8 -> 6 -> 4.",
      },
      {
        kind: "prediction",
        prompt: "What is y after the loop?",
        code: "y = 5\nfor i in range(3):\n    y = y + i",
        options: ["7", "8", "9"],
        answer: "8",
        hint: "The values added are 0, then 1, then 2.",
        explanation: "5 + 0 + 1 + 2 is 8.",
      },
      {
        kind: "prediction",
        prompt: "What is value after the loop?",
        code: "value = 5\nfor i in range(2):\n    value = value + i",
        options: ["5", "6", "7"],
        answer: "6",
        hint: "range(2) gives 0 and 1; add both to 5.",
        explanation: "5 + 0 + 1 is 6.",
      },
    ],
  },
  {
    title: "Apply the pattern",
    description: "Combine the starting value, repeat count, and update step.",
    questions: [
      {
        kind: "prediction",
        prompt: "What is start after the loop?",
        code: "start = 7\nfor i in range(2):\n    start = start + 5",
        options: ["12", "17", "22"],
        answer: "17",
        hint: "Add 5 twice to the starting value 7.",
        explanation: "7 + (2 x 5) is 17.",
      },
      {
        kind: "prediction",
        prompt: "What is x after three turns?",
        code: "x = 4\nfor i in range(3):\n    x = x + 3",
        options: ["10", "13", "14"],
        answer: "13",
        hint: "There are three updates of 3, starting at 4.",
        explanation: "4 + (3 x 3) is 13.",
      },
      {
        kind: "prediction",
        prompt: "What is total after the loop?",
        code: "total = 20\nfor i in range(3):\n    total = total - 4",
        options: ["8", "12", "16"],
        answer: "8",
        hint: "Subtract 4 once for each of the three turns.",
        explanation: "20 -> 16 -> 12 -> 8.",
      },
      {
        kind: "prediction",
        prompt: "What is total after all four turns?",
        code: "total = 0\nfor i in range(4):\n    total = total + i + 1",
        options: ["6", "10", "12"],
        answer: "10",
        hint: "The values added are 1, 2, 3, and 4.",
        explanation: "1 + 2 + 3 + 4 is 10.",
      },
      {
        kind: "prediction",
        prompt: "What value does x have at the end?",
        code: "x = 3\nfor i in range(5):\n    x = x + 2",
        options: ["11", "13", "15"],
        answer: "13",
        hint: "Start at 3 and add 2 on each of five turns.",
        explanation: "3 + (5 x 2) is 13.",
      },
    ],
  },
  {
    title: "Complete the code",
    description: "Type the missing Python expression or statement yourself.",
    questions: [
      {
        kind: "missing-code",
        prompt: "Write the line that adds 2 to x on every turn.",
        code: "x = 5\nfor i in range(3):\n    # write the missing line\n    print(x)",
        answer: "x = x + 2",
        acceptedAnswers: ["x += 2"],
        hint: "Assign x to its current value plus 2.",
        explanation: "The update line is x = x + 2.",
      },
      {
        kind: "missing-code",
        prompt: "Add 2 to total on each of the four turns.",
        code: "total = 0\nfor i in range(4):\n    # write the missing line",
        answer: "total += 2",
        acceptedAnswers: ["total = total + 2"],
        hint: "Use the current total and increase it by 2.",
        explanation: "The augmented assignment total += 2 adds 2 each turn.",
      },
      {
        kind: "missing-code",
        prompt: "Increase count by one each time the loop runs.",
        code: "count = 0\nfor i in range(3):\n    count = count + ___",
        answer: "1",
        hint: "A counter usually increases by one on every turn.",
        explanation: "Adding 1 each turn makes count finish at 3.",
      },
      {
        kind: "missing-code",
        prompt: "Print the current loop index.",
        code: "for i in range(3):\n    print(___)",
        answer: "i",
        hint: "The loop variable stores the current index.",
        explanation: "Use i to print the current loop index.",
      },
      {
        kind: "missing-code",
        prompt: "Add the current index to score on each turn.",
        code: "score = 0\nfor i in range(4):\n    score = score + ___",
        answer: "i",
        hint: "Use the variable that changes on each loop turn.",
        explanation: "Adding i accumulates the index values 0, 1, 2, and 3.",
      },
    ],
  },
  {
    title: "Debug the loop",
    description: "Find the cause of a bug and choose a direct correction.",
    questions: [
      {
        kind: "debugging",
        prompt: "What syntax fix does this loop need?",
        code: "for i in range(3)\n    print(i)",
        options: [
          "Add a colon after range(3)",
          "Rename i to x",
          "Remove the indentation",
        ],
        answer: "Add a colon after range(3)",
        hint: "A Python for statement ends with punctuation before its body.",
        explanation: "Add a colon: for i in range(3):",
      },
      {
        kind: "debugging",
        prompt: "Why does the first output show 5 instead of 7?",
        code: "x = 5\nfor i in range(3):\n    print(x)\n    x = x + 2",
        options: [
          "The value is printed before it is updated",
          "range(3) runs only once",
          "x must start at 7",
        ],
        answer: "The value is printed before it is updated",
        hint: "Read the two indented lines in their execution order.",
        explanation: "Move x = x + 2 before print(x) to show each updated value.",
      },
      {
        kind: "debugging",
        prompt: "Which change makes total accumulate the indexes?",
        code: "total = 0\nfor i in range(3):\n    total = i",
        options: ["Change to total += i", "Change range(3) to range(4)", "Print i twice"],
        answer: "Change to total += i",
        hint: "The current line replaces total instead of adding to it.",
        explanation: "total += i keeps the previous total and adds each new index.",
      },
      {
        kind: "debugging",
        prompt: "Why can this program raise a NameError?",
        code: "x = 5\nprint(total)",
        options: [
          "total was never assigned",
          "print cannot show numbers",
          "x must be inside a loop",
        ],
        answer: "total was never assigned",
        hint: "Compare the name that receives a value with the name being printed.",
        explanation: "The code assigns x but prints total, which does not exist.",
      },
      {
        kind: "debugging",
        prompt: "Which loop runs exactly three times?",
        code: "for i in range(1, 3):\n    print(i)",
        options: [
          "for i in range(3):",
          "for i in range(1, 3):",
          "for i in range(4):",
        ],
        answer: "for i in range(3):",
        hint: "range(1, 3) contains only 1 and 2.",
        explanation: "range(3) produces 0, 1, and 2, so the body runs three times.",
      },
    ],
  },
  {
    title: "Plan an algorithm",
    description: "Work out a small repeat-and-update plan, then enter its result.",
    questions: [
      {
        kind: "algorithm",
        prompt: "Start at 2 and add 3 on each of four turns. What is the final total?",
        code: "total = 2\nrepeat 4 times:\n    add 3 to total",
        answer: "14",
        hint: "Initialize first, then apply the update four times.",
        explanation: "2 + (4 x 3) is 14.",
      },
      {
        kind: "algorithm",
        prompt: "Add each number from 1 through 4. What sum should the algorithm produce?",
        code: "sum = 0\nfor number from 1 through 4:\n    add number to sum",
        answer: "10",
        hint: "The values being added are 1, 2, 3, and 4.",
        explanation: "1 + 2 + 3 + 4 is 10.",
      },
      {
        kind: "algorithm",
        prompt: "Start at 8 and subtract 2 on each of three turns. What remains?",
        code: "value = 8\nrepeat 3 times:\n    subtract 2 from value",
        answer: "2",
        hint: "Subtract 2 three separate times from 8.",
        explanation: "8 -> 6 -> 4 -> 2.",
      },
      {
        kind: "algorithm",
        prompt: "A counter starts at 0 and increases by 1 five times. What is its final value?",
        code: "counter = 0\nrepeat 5 times:\n    counter = counter + 1",
        answer: "5",
        hint: "The counter gains one on each of five turns.",
        explanation: "Starting at 0 and adding 1 five times gives 5.",
      },
      {
        kind: "algorithm",
        prompt: "Start at 3 and add 2 on each of five turns. What is the final value?",
        code: "x = 3\nrepeat 5 times:\n    x = x + 2",
        answer: "13",
        hint: "There are five additions of 2 to the starting value 3.",
        explanation: "3 + (5 x 2) is 13.",
      },
    ],
  },
];

export function getNextPracticePosition(
  setIndex: number,
  questionIndex: number,
): { setIndex: number; questionIndex: number } | null {
  const currentSet = practiceQuestionSets[setIndex];
  if (
    !currentSet ||
    !Number.isInteger(questionIndex) ||
    questionIndex < 0 ||
    questionIndex >= currentSet.questions.length
  ) {
    return null;
  }

  if (questionIndex + 1 < currentSet.questions.length) {
    return { setIndex, questionIndex: questionIndex + 1 };
  }

  return setIndex + 1 < practiceQuestionSets.length
    ? { setIndex: setIndex + 1, questionIndex: 0 }
    : null;
}

export function isPracticeAnswerCorrect(
  question: PracticeQuestion,
  submittedAnswer: string,
): boolean {
  const acceptedAnswers = [question.answer, ...(question.acceptedAnswers ?? [])];
  if (question.kind === "missing-code") {
    const normalizedSubmission = submittedAnswer.replace(/\s+/g, "");
    return acceptedAnswers.some(
      (answer) => normalizedSubmission === answer.replace(/\s+/g, ""),
    );
  }
  return acceptedAnswers.some((answer) => submittedAnswer.trim() === answer);
}

export function getLearningState(progress: LearningProgress): LearningState {
  if (progress.needsRevision) return "needs revision";
  if (progress.successfulRecall) return "retained";
  if (
    progress.correctPredictions > 0 &&
    (progress.successfulApplications > 0 ||
      (progress.successfulExplanations ?? 0) > 0)
  ) {
    return "understood";
  }
  if (progress.studied) return "studied";
  return "not studied";
}

export function isLevelComplete(level: Level, progress: LearningProgress): boolean {
  if (level === 1) {
    return (
      progress.levelOneCompleted === true ||
      (progress.studied &&
        progress.correctPredictions > 0 &&
        (progress.successfulApplications > 0 ||
          (progress.successfulExplanations ?? 0) > 0) &&
        getLearningState(progress) === "retained" &&
        progress.levelOneAssessment)
    );
  }

  if (level === 2) {
    return (
      isLevelUnlocked(2, progress) &&
      (progress.levelTwoCompleted === true ||
        (progress.levelTwoChallenge && progress.levelTwoAssessment))
    );
  }

  return false;
}

export function isLevelUnlocked(level: Level, progress: LearningProgress): boolean {
  if (level === 1) return true;
  if (level === 2) return isLevelComplete(1, progress);
  return isLevelComplete(1, progress) && isLevelComplete(2, progress);
}

export function isStoredLearningStore(value: unknown): value is LearningStore {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<LearningStore>;
  const progress = candidate.progress;

  return (
    (candidate.activeLevel === 1 ||
      candidate.activeLevel === 2 ||
      candidate.activeLevel === 3) &&
    !!progress &&
    typeof progress.studied === "boolean" &&
    typeof progress.correctPredictions === "number" &&
    typeof progress.successfulApplications === "number" &&
    (progress.successfulExplanations === undefined ||
      (typeof progress.successfulExplanations === "number" &&
        Number.isInteger(progress.successfulExplanations) &&
        progress.successfulExplanations >= 0)) &&
    typeof progress.recallAttempts === "number" &&
    typeof progress.successfulRecall === "boolean" &&
    typeof progress.needsRevision === "boolean" &&
    typeof progress.levelOneAssessment === "boolean" &&
    typeof progress.levelTwoChallenge === "boolean" &&
    typeof progress.levelTwoAssessment === "boolean" &&
    (progress.levelOneCompleted === undefined ||
      typeof progress.levelOneCompleted === "boolean") &&
    (progress.levelTwoCompleted === undefined ||
      typeof progress.levelTwoCompleted === "boolean") &&
    (progress.levelTwoUnlocked === undefined ||
      typeof progress.levelTwoUnlocked === "boolean") &&
    (progress.levelThreeUnlocked === undefined ||
      typeof progress.levelThreeUnlocked === "boolean")
  );
}
