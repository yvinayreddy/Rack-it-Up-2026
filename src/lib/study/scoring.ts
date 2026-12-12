/**
 * Pure grading and spaced-repetition maths. No database, no AI, fully testable.
 */
import { clamp } from "@/lib/shared/utils";

export interface GradableQuestion {
  id: string;
  answer: string;
  kind: "MULTIPLE_CHOICE" | "SHORT_ANSWER" | "LONG_ANSWER" | "CODE";
}

export interface GradedAnswer {
  questionId: string;
  correct: boolean;
  awarded: number;
  max: number;
}

export interface QuizScore {
  score: number;
  maxScore: number;
  percent: number;
  graded: GradedAnswer[];
}

function normalise(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Deterministic grading used for multiple choice and short answers.
 * Free-text answers (LONG_ANSWER, CODE) are marked as ungraded (0 awarded)
 * and should be sent through AI evaluation instead.
 */
export function gradeQuiz(
  questions: GradableQuestion[],
  answers: Record<string, string>,
): QuizScore {
  const graded = questions.map<GradedAnswer>((question) => {
    const submitted = answers[question.id];

    if (submitted === undefined || submitted.trim() === "") {
      return { questionId: question.id, correct: false, awarded: 0, max: 1 };
    }

    if (question.kind === "LONG_ANSWER" || question.kind === "CODE") {
      // Not auto-gradable without a model; caller handles these separately.
      return { questionId: question.id, correct: false, awarded: 0, max: 1 };
    }

    const correct = normalise(submitted) === normalise(question.answer);
    return { questionId: question.id, correct, awarded: correct ? 1 : 0, max: 1 };
  });

  const score = graded.reduce((total, item) => total + item.awarded, 0);
  const maxScore = graded.reduce((total, item) => total + item.max, 0);

  return {
    score,
    maxScore,
    percent: maxScore === 0 ? 0 : Math.round((score / maxScore) * 100),
    graded,
  };
}

export interface CardState {
  easeFactor: number;
  interval: number;
  dueAt: Date;
}

/**
 * Simplified SM-2 scheduler.
 * `quality` is the student's recall rating: 0-2 = forgot, 3 = hard,
 * 4 = good, 5 = easy.
 */
export function scheduleReview(
  state: CardState,
  quality: number,
  now: Date = new Date(),
): CardState {
  const q = clamp(Math.round(quality), 0, 5);

  let easeFactor = state.easeFactor;
  let interval: number;

  if (q < 3) {
    // Lapse: review again today and slightly reduce ease.
    interval = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    if (state.interval === 0) interval = 1;
    else if (state.interval === 1) interval = 6;
    else interval = Math.round(state.interval * easeFactor);

    easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - q) * 0.08));
  }

  const dueAt = new Date(now);
  if (interval === 0) dueAt.setMinutes(dueAt.getMinutes() + 10);
  else dueAt.setDate(dueAt.getDate() + interval);

  return { easeFactor: Number(easeFactor.toFixed(2)), interval, dueAt };
}

/** Mastery score (0-1) blended from accuracy and coverage. */
export function computeMastery(input: {
  correct: number;
  attempted: number;
  topicsCovered: number;
  topicsTotal: number;
}): number {
  const accuracy = input.attempted === 0 ? 0 : input.correct / input.attempted;
  const coverage = input.topicsTotal === 0 ? 0 : input.topicsCovered / input.topicsTotal;
  return Number(clamp(accuracy * 0.75 + coverage * 0.25, 0, 1).toFixed(3));
}
