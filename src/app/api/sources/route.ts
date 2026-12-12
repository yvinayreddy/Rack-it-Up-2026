import { z } from "zod";
import { ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

const createSourceSchema = z.object({
  title: z.string().min(1).max(200),
  kind: z.enum(["PDF", "DOCUMENT", "SLIDE", "WEB", "VIDEO", "AUDIO", "NOTE"]),
  text: z.string().optional(),
  sourceUrl: z.string().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();

    const sources = await prisma.source.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        kind: true,
        status: true,
        createdAt: true,
        _count: { select: { chunks: true } },
      },
    });

    return ok(
      sources.map(({ _count, ...source }) => ({ ...source, chunkCount: _count.chunks })),
    );
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

/** Create a source. Pasted notes are stored inline and ready to process. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = createSourceSchema.parse(await request.json());

    const source = await prisma.source.create({
      data: {
        userId: user.id,
        title: body.title,
        kind: body.kind,
        sourceUrl: body.sourceUrl,
        status: body.kind === "NOTE" && body.text ? "PROCESSING" : "PENDING",
      },
      select: { id: true, title: true, kind: true, status: true, createdAt: true },
    });

    // Inline notes skip object storage; the text is handed straight to the
    // ingestion route which chunks and indexes it.
    if (body.text) {
      await prisma.sourceChunk.create({
        data: { sourceId: source.id, ordinal: 0, content: body.text },
      });
    }

    return ok(source, 201);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
