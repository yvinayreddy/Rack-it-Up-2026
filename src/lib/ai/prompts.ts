/**
 * Prompt templates. Keep every instruction the model receives in this file so
 * prompt changes are reviewable in one place.
 */
import type { ChatMessageInput } from "@/lib/ai/provider";

const GROUNDING_RULES = `Rules:
- Answer using only the provided study material.
- If the material does not cover the question, say so plainly instead of guessing.
- Cite the excerpt numbers you used, for example [1] or [2].
- Keep the main answer short, then add detail only if it helps.`;

export function tutorMessages(input: {
  question: string;
  context: string;
  history?: ChatMessageInput[];
  style?: "plain" | "detailed";
}): ChatMessageInput[] {
  const style =
    input.style === "detailed"
      ? "Explain thoroughly with worked reasoning."
      : "Explain in plain language a student can follow.";

  return [
    {
      role: "system",
      content: `You are a patient study tutor for a student revising their own material.\n${GROUNDING_RULES}\n${style}`,
    },
    ...(input.history ?? []),
    {
      role: "user",
      content: `Study material excerpts:\n${input.context}\n\nQuestion: ${input.question}`,
    },
  ];
}

export function summaryMessages(input: { title: string; context: string }): ChatMessageInput[] {
  return [
    {
      role: "system",
      content: `You summarise study material into a revision outline.\n${GROUNDING_RULES}\nReturn markdown with: a 3-sentence overview, then "## Key topics" as a nested list, then "## Terms to remember" with term - definition pairs.`,
    },
    {
      role: "user",
      content: `Document: ${input.title}\n\nExcerpts:\n${input.context}`,
    },
  ];
}

export function quizMessages(input: {
  context: string;
  count: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}): ChatMessageInput[] {
  return [
    {
      role: "system",
      content: `You write practice questions from study material.\n${GROUNDING_RULES}\nDifficulty: ${input.difficulty}. Write exactly ${input.count} questions.`,
    },
    {
      role: "user",
      content: `Return JSON of the form:
{"questions":[{"kind":"MULTIPLE_CHOICE","prompt":"...","options":["...","..."],"answer":"...","explanation":"..."}]}

kind is one of MULTIPLE_CHOICE, SHORT_ANSWER, LONG_ANSWER, CODE.
For MULTIPLE_CHOICE provide 4 options and make "answer" exactly one of them.
For other kinds provide an empty options array and put the model answer in "answer".

Study material:
${input.context}`,
    },
  ];
}

export function flashcardMessages(input: { context: string; count: number }): ChatMessageInput[] {
  return [
    {
      role: "system",
      content: `You write spaced-repetition flash cards.\n${GROUNDING_RULES}\nWrite exactly ${input.count} cards. Front is a single question or term, back is a short answer under 30 words.`,
    },
    {
      role: "user",
      content: `Return JSON: {"cards":[{"front":"...","back":"..."}]}

Study material:
${input.context}`,
    },
  ];
}

export function studyPlanMessages(input: {
  goal: string;
  topics: string[];
  days: number;
  minutesPerDay: number;
}): ChatMessageInput[] {
  return [
    {
      role: "system",
      content: `You build realistic study schedules. Do not overload the student: total planned minutes per day must not exceed ${input.minutesPerDay}.`,
    },
    {
      role: "user",
      content: `Goal: ${input.goal}
Topics: ${input.topics.join(", ") || "(infer from the goal)"}
Plan length: ${input.days} days, ${input.minutesPerDay} minutes per day.

Return JSON: {"title":"...","tasks":[{"title":"...","topic":"...","day":1,"estimatedMinutes":30}]}
"day" is a 1-based offset from the plan start.`,
    },
  ];
}

export function evaluateAnswerMessages(input: {
  question: string;
  modelAnswer: string;
  studentAnswer: string;
}): ChatMessageInput[] {
  return [
    {
      role: "system",
      content:
        'You grade a student answer against a model answer. Be encouraging but honest. Return JSON: {"score":0-1,"feedback":"...","missingPoints":["..."]}',
    },
    {
      role: "user",
      content: `Question: ${input.question}
Model answer: ${input.modelAnswer}
Student answer: ${input.studentAnswer}`,
    },
  ];
}
