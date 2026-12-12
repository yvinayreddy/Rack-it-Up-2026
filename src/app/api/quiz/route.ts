import { z } from "zod";
import { fail, ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { generateQuiz } from "@/lib/study/quiz";
import { gradeQuiz } from "@/lib/study/scoring";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const createQuizSchema = z.object({
  sourceId: z.string(),
  count: z.number().int().min(1).max(20).optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
});

const submitSchema = z.object({
  quizId: z.string(),
  answers: z.record(z.string(), z.string()),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createQuizSchema.parse(await request.json());

    const source = await prisma.source.findFirst({
      where: { id: body.sourceId, userId: user.id },
      include: { chunks: { orderBy: { ordinal: "asc" }, take: 30 } },
    });
    if (!source) return fail("Source not found.", 404, "NOT_FOUND");

    const context = source.chunks.map((chunk) => chunk.content).join("\n\n");
    const questions = await generateQuiz({
      context,
      count: body.count,
      difficulty: body.difficulty,
    });

    const quiz = await prisma.quiz.create({
      data: {
        userId: user.id,
        sourceId: source.id,
        title: `${source.title} quiz`,
        difficulty: body.difficulty ?? "MEDIUM",
        questions: {
          create: questions.map((question) => ({
            ordinal: question.ordinal,
            kind: question.kind,
            prompt: question.prompt,
            options: question.options,
            answer: question.answer,
            explanation: question.explanation,
          })),
        },
      },
      include: { questions: { orderBy: { ordinal: "asc" } } },
    });

    return ok(quiz, 201);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

/** Submit answers and store a graded attempt. */
export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const body = submitSchema.parse(await request.json());

    const quiz = await prisma.quiz.findFirst({
      where: { id: body.quizId, userId: user.id },
      include: { questions: true },
    });
    if (!quiz) return fail("Quiz not found.", 404, "NOT_FOUND");

    const result = gradeQuiz(
      quiz.questions.map((question) => ({
        id: question.id,
        answer: question.answer,
        kind: question.kind,
      })),
      body.answers,
    );

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id,
        userId: user.id,
        score: result.score,
        maxScore: result.maxScore,
        answers: body.answers,
        completedAt: new Date(),
      },
    });

    return ok({ attemptId: attempt.id, ...result });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
