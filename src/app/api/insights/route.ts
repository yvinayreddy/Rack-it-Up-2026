import { ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

/** Aggregated learning insights for the dashboard. */
export async function GET() {
  try {
    const user = await requireUser();

    const [topics, attempts, sourceCount, dueCards] = await Promise.all([
      prisma.topicProgress.findMany({
        where: { userId: user.id },
        orderBy: { mastery: "asc" },
      }),
      prisma.quizAttempt.findMany({
        where: { userId: user.id, completedAt: { not: null } },
        orderBy: { completedAt: "desc" },
        take: 20,
        select: { id: true, score: true, maxScore: true, completedAt: true },
      }),
      prisma.source.count({ where: { userId: user.id } }),
      prisma.flashcard.count({ where: { userId: user.id, dueAt: { lte: new Date() } } }),
    ]);

    const averagePercent =
      attempts.length === 0
        ? 0
        : Math.round(
            attempts.reduce(
              (total, attempt) =>
                total + (attempt.maxScore === 0 ? 0 : (attempt.score / attempt.maxScore) * 100),
              0,
            ) / attempts.length,
          );

    return ok({
      sourceCount,
      dueCards,
      averagePercent,
      recentAttempts: attempts,
      weakestTopics: topics.slice(0, 3),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
