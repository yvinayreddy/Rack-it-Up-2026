import { fail, ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const source = await prisma.source.findFirst({
      where: { id, userId: user.id },
      include: {
        chunks: { orderBy: { ordinal: "asc" }, select: { id: true, ordinal: true, content: true } },
      },
    });

    if (!source) return fail("Source not found.", 404, "NOT_FOUND");
    return ok(source);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await params;

    // Scoped delete: a user can only remove their own material.
    const deleted = await prisma.source.deleteMany({ where: { id, userId: user.id } });
    if (deleted.count === 0) return fail("Source not found.", 404, "NOT_FOUND");

    return ok({ id });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}
