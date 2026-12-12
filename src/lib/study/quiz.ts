import { z } from "zod";
import { chatJson } from "@/lib/ai/provider";
import { quizMessages } from "@/lib/ai/prompts";
import type { Difficulty, QuestionKind, QuizQuestionDto } from "@/lib/shared/types";

const generatedQuizSchema = z.object({
  questions: z.array(
    z.object({
      kind: z.enum(["MULTIPLE_CHOICE", "SHORT_ANSWER", "LONG_ANSWER", "CODE"]),
      prompt: z.string().min(1),
      options: z.array(z.string()).default([]),
      answer: z.string().min(1),
      explanation: z.string().optional(),
    }),
  ),
});

export interface GenerateQuizInput {
  context: string;
  count?: number;
  difficulty?: Difficulty;
}

/**
 * Ask the model for practice questions and normalise the result into DTOs.
 * Invalid model output throws instead of silently producing an empty quiz.
 */
export async function generateQuiz(input: GenerateQuizInput): Promise<QuizQuestionDto[]> {
  const count = input.count ?? 5;
  const difficulty = input.difficulty ?? "MEDIUM";

  const raw = await chatJson(
    quizMessages({ context: input.context, count, difficulty }),
    generatedQuizSchema,
  );

  return raw.questions.slice(0, count).map((question, index) => ({
    id: `q${index + 1}`,
    ordinal: index,
    kind: question.kind as QuestionKind,
    prompt: question.prompt,
    options: question.options,
    answer: question.answer,
    explanation: question.explanation,
  }));
}
