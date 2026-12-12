/**
 * Ingestion step: turn a source's text into indexed chunks.
 *
 * This route implements the chunk + store half of the pipeline. Embedding is
 * the remaining piece: once an embedding model is configured, add a call to
 * `embedTexts` and write the vectors to `SourceChunk.embedding`.
 */
import { fail, ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { chunkText } from "@/lib/ai/rag";
import { estimateTokens } from "@/lib/shared/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const source = await prisma.source.findFirst({
      where: { id, userId: user.id },
      include: { chunks: { orderBy: { ordinal: "asc" } } },
    });

    if (!source) return fail("Source not found.", 404, "NOT_FOUND");
    if (source.chunks.length === 0) {
      return fail(
        "This source has no extracted text yet. Upload/parse support lives in src/lib/extraction.",
        409,
        "NO_TEXT",
      );
    }

    const raw = source.chunks.map((chunk) => chunk.content).join("\n\n");
    const pieces = chunkText(raw);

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
      prisma.source.update({ where: { id: source.id }, data: { status: "READY" } }),
    ]);

    return ok({ id: source.id, chunkCount: pieces.length, status: "READY" });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
