import { describe, expect, it } from "vitest";
import { computeMastery, gradeQuiz, scheduleReview } from "@/lib/study/scoring";

describe("gradeQuiz", () => {
  const questions = [
    { id: "q1", answer: "Mitochondria", kind: "MULTIPLE_CHOICE" as const },
    { id: "q2", answer: "Osmosis", kind: "SHORT_ANSWER" as const },
    { id: "q3", answer: "long form", kind: "LONG_ANSWER" as const },
  ];

  it("scores correct objective answers and ignores free text", () => {
    const result = gradeQuiz(questions, {
      q1: "  mitochondria ",
      q2: "Diffusion",
      q3: "an essay",
    });

    expect(result.score).toBe(1);
    expect(result.maxScore).toBe(3);
    expect(result.percent).toBe(33);
    expect(result.graded.find((item) => item.questionId === "q3")?.correct).toBe(false);
  });

  it("treats a blank answer as incorrect without throwing", () => {
    const result = gradeQuiz(questions, { q1: "", q2: "", q3: "" });
    expect(result.score).toBe(0);
    expect(result.percent).toBe(0);
  });
});

describe("scheduleReview", () => {
  const now = new Date("2026-01-01T09:00:00.000Z");

  it("advances the interval for a good recall", () => {
    const first = scheduleReview({ easeFactor: 2.5, interval: 0, dueAt: now }, 4, now);
    expect(first.interval).toBe(1);

    const second = scheduleReview({ ...first, dueAt: now }, 4, now);
    expect(second.interval).toBe(6);

    const third = scheduleReview({ ...second, dueAt: now }, 4, now);
    expect(third.interval).toBeGreaterThan(6);
  });

  it("resets a lapsed card and never drops ease below 1.3", () => {
    const lapsed = scheduleReview({ easeFactor: 1.4, interval: 20, dueAt: now }, 1, now);
    expect(lapsed.interval).toBe(0);
    expect(lapsed.easeFactor).toBeGreaterThanOrEqual(1.3);
    expect(lapsed.dueAt.getTime()).toBeGreaterThan(now.getTime());
  });
});

describe("computeMastery", () => {
  it("blends accuracy with coverage", () => {
    expect(computeMastery({ correct: 8, attempted: 10, topicsCovered: 2, topicsTotal: 4 })).toBe(
      0.725,
    );
  });

  it("returns zero when nothing has been attempted", () => {
    expect(computeMastery({ correct: 0, attempted: 0, topicsCovered: 0, topicsTotal: 0 })).toBe(0);
  });
});
