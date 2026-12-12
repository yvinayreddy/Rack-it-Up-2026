import { z } from "zod";
import { fail, ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { generateFlashcards } from "@/lib/study/flashcards";
import { scheduleReview } from "@/lib/study/scoring";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const generateSchema = z.object({
  sourceId: z.string(),
  count: z.number().int().min(1).max(40).optional(),
});

const reviewSchema = z.object({
  cardId: z.string(),
  quality: z.number().int().min(0).max(5),
});

/** Due cards for the current user. */
export async function GET() {
  try {
    const user = await requireUser();

    const cards = await prisma.flashcard.findMany({
      where: { userId: user.id, dueAt: { lte: new Date() } },
      orderBy: { dueAt: "asc" },
      take: 50,
      select: { id: true, front: true, back: true, dueAt: true },
    });

    return ok(cards);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

/** Generate cards from a source. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = generateSchema.parse(await request.json());

    const source = await prisma.source.findFirst({
      where: { id: body.sourceId, userId: user.id },
      include: { chunks: { orderBy: { ordinal: "asc" }, take: 30 } },
    });
    if (!source) return fail("Source not found.", 404, "NOT_FOUND");

    const cards = await generateFlashcards({
      context: source.chunks.map((chunk) => chunk.content).join("\n\n"),
      count: body.count,
    });

    await prisma.flashcard.createMany({
      data: cards.map((card) => ({
        userId: user.id,
        sourceId: source.id,
        front: card.front,
        back: card.back,
      })),
    });

    return ok({ created: cards.length }, 201);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

/** Record a review rating and reschedule the card. */
export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const body = reviewSchema.parse(await request.json());

    const card = await prisma.flashcard.findFirst({
      where: { id: body.cardId, userId: user.id },
    });
    if (!card) return fail("Card not found.", 404, "NOT_FOUND");

    const next = scheduleReview(
      { easeFactor: card.easeFactor, interval: card.interval, dueAt: card.dueAt },
      body.quality,
    );

    const updated = await prisma.flashcard.update({
      where: { id: card.id },
      data: {
        easeFactor: next.easeFactor,
        interval: next.interval,
        dueAt: next.dueAt,
      },
      select: { id: true, dueAt: true, interval: true },
    });

    return ok(updated);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
