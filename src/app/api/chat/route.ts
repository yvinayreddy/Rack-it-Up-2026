import { z } from "zod";
import { ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { chatComplete } from "@/lib/ai/provider";
import { buildContext, rankChunks } from "@/lib/ai/rag";
import { tutorMessages } from "@/lib/ai/prompts";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const chatSchema = z.object({
  sessionId: z.string().optional(),
  sourceId: z.string().optional(),
  question: z.string().min(1).max(4000),
  style: z.enum(["plain", "detailed"]).optional(),
});

/**
 * Grounded tutor answer.
 * Retrieval currently uses every chunk of the selected source; swap
 * `rankChunks` for a pgvector similarity query once embeddings are stored.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = chatSchema.parse(await request.json());

    const session = body.sessionId
      ? await prisma.chatSession.findFirst({ where: { id: body.sessionId, userId: user.id } })
      : await prisma.chatSession.create({
          data: { userId: user.id, sourceId: body.sourceId, title: body.question.slice(0, 60) },
        });

    if (!session) return ok({ error: "Chat session not found." }, 404);

    const chunks = await prisma.sourceChunk.findMany({
      where: session.sourceId ? { sourceId: session.sourceId } : { source: { userId: user.id } },
      take: 40,
      include: { source: { select: { title: true } } },
    });

    const candidates = chunks.map((chunk) => ({
      chunk: {
        id: chunk.id,
        sourceId: chunk.sourceId,
        sourceTitle: chunk.source.title,
        content: chunk.content,
      },
      // Embeddings are not stored yet, so ranking falls back to source order.
      embedding: [],
    }));

    const context = buildContext(rankChunks([], candidates, { limit: 6 }).map(({ score, ...rest }) => {
      void score;
      return rest;
    }));

    const answer = await chatComplete(
      tutorMessages({ question: body.question, context, style: body.style }),
      { temperature: 0.3 },
    );

    await prisma.chatMessage.createMany({
      data: [
        { sessionId: session.id, role: "USER", content: body.question },
        { sessionId: session.id, role: "ASSISTANT", content: answer },
      ],
    });

    return ok({ sessionId: session.id, answer });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
