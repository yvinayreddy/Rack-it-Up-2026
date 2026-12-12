/**
 * Ingestion step: turn a source's extracted text into indexed chunks.
 *
 * Re-runnable. Chunks are derived data, so a re-process replaces them from the
 * text stored on the source row; the source never has to be uploaded again.
 * Embedding runs when an AI provider is configured and is best effort - text
 * without vectors is still reachable through the ordering fallback in
 * /api/chat, so a provider failure is recorded on the source instead of
 * throwing the chunks away.
 */
import { fail, ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { chunkText } from "@/lib/ai/rag";
import { embedTexts } from "@/lib/ai/provider";
import { env, isAiConfigured } from "@/lib/env";
import { estimateTokens } from "@/lib/shared/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const source = await prisma.source.findFirst({
      where: { id, userId: user.id },
      select: {
        id: true,
        extractedText: true,
        chunks: { orderBy: { ordinal: "asc" }, select: { content: true } },
      },
    });

    if (!source) return fail("Source not found.", 404, "NOT_FOUND");

    // Text lives on the source row; older rows may only carry a raw chunk.
    const raw = (
      source.extractedText ?? source.chunks.map((chunk) => chunk.content).join("\n\n")
    ).trim();

    if (!raw) {
      return fail(
        "This source has no extracted text yet. Upload/parse support lives in src/lib/extraction.",
        409,
        "NO_TEXT",
      );
    }

    const pieces = chunkText(raw);
    if (pieces.length === 0) {
      return fail("That text produced no chunks.", 409, "NO_TEXT");
    }

    await prisma.source.update({
      where: { id: source.id },
      data: { status: "PROCESSING", error: null },
    });

    try {
      await prisma.$transaction([
        prisma.sourceChunk.deleteMany({ where: { sourceId: source.id } }),
        prisma.sourceChunk.createMany({
          data: pieces.map((content, ordinal) => ({
            sourceId: source.id,
            ordinal,
            content,
            tokenCount: estimateTokens(content),
          })),
        }),
      ]);
    } catch (error) {
      await markFailed(source.id, error);
      throw error;
    }

    const embedding = await embedChunks(source.id);

    const updated = await prisma.source.update({
      where: { id: source.id },
      data: { status: "READY", error: embedding.error },
      select: { id: true, status: true },
    });

    return ok({
      id: updated.id,
      status: updated.status,
      chunkCount: pieces.length,
      embedded: embedding.embedded,
      embeddingError: embedding.error,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

async function markFailed(sourceId: string, error: unknown) {
  const message = error instanceof Error ? error.message : "Processing failed.";
  await prisma.source
    .update({
      where: { id: sourceId },
      data: { status: "FAILED", error: message.slice(0, 500) },
    })
    .catch(() => undefined);
}

async function embedChunks(sourceId: string): Promise<{ embedded: boolean; error: string | null }> {
  if (!isAiConfigured || !env.AI_EMBEDDING_MODEL) {
    return { embedded: false, error: null };
  }

  try {
    const chunks = await prisma.sourceChunk.findMany({
      where: { sourceId },
      orderBy: { ordinal: "asc" },
      select: { id: true, content: true },
    });

    const vectors = await embedTexts(
      chunks.map((chunk) => chunk.content),
      { model: env.AI_EMBEDDING_MODEL },
    );

    // pgvector rejects a length that differs from the column's declared size,
    // so check here and say exactly what to change.
    const dimensions = env.AI_EMBEDDING_DIMENSIONS;
    const mismatched = vectors.find((vector) => vector.length !== dimensions);
    if (mismatched) {
      throw new Error(
        `The embedding model returned ${mismatched.length} dimensions but the schema stores ` +
          `vector(${dimensions}). Change AI_EMBEDDING_DIMENSIONS and the schema together.`,
      );
    }

    // `embedding` is an Unsupported() column, so it is written with raw SQL.
    await prisma.$transaction(
      chunks.map(
        (chunk, index) =>
          prisma.$executeRaw`UPDATE "SourceChunk" SET embedding = ${toVectorLiteral(vectors[index])}::vector WHERE id = ${chunk.id}`,
      ),
    );

    return { embedded: true, error: null };
  } catch (error) {
    console.error("[sources/process] embedding failed", error);
    return {
      embedded: false,
      error:
        error instanceof Error ? error.message.slice(0, 500) : "Embedding the chunks failed.",
    };
  }
}

function toVectorLiteral(vector: number[]) {
  return `[${vector.join(",")}]`;
}
