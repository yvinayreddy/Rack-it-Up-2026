import { fail, ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { deleteObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/** One source with its chunks, in reading order. */
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const source = await prisma.source.findFirst({
      where: { id, userId: user.id },
      select: {
        id: true,
        title: true,
        kind: true,
        status: true,
        mimeType: true,
        sizeBytes: true,
        sourceUrl: true,
        error: true,
        createdAt: true,
        updatedAt: true,
        // The raw text is long; callers get its length and read the chunks.
        extractedText: true,
        chunks: {
          orderBy: { ordinal: "asc" },
          select: { id: true, ordinal: true, content: true, tokenCount: true, page: true },
        },
      },
    });

    if (!source) return fail("Source not found.", 404, "NOT_FOUND");

    const { extractedText, chunks, ...rest } = source;
    return ok({
      ...rest,
      textLength: extractedText?.length ?? 0,
      chunkCount: chunks.length,
      chunks,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

/**
 * Delete a source, its chunks, and any stored original.
 *
 * Chunks and dependent rows go with the source through the cascade in
 * prisma/schema.prisma; the stored file is removed separately because it lives
 * outside the database.
 */
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;

    // Scoped lookup: a user can only remove their own material.
    const source = await prisma.source.findFirst({
      where: { id, userId: user.id },
      select: { id: true, storageKey: true },
    });
    if (!source) return fail("Source not found.", 404, "NOT_FOUND");

    const deleted = await prisma.source.delete({
      where: { id: source.id },
      select: { id: true, _count: { select: { chunks: true } } },
    });

    if (source.storageKey) {
      // The row is already gone, so a storage hiccup must not fail the request.
      await deleteObject(source.storageKey).catch((error) => {
        console.error("[sources] could not delete stored object", source.storageKey, error);
      });
    }

    return ok({ id: deleted.id, deletedChunks: deleted._count.chunks });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
