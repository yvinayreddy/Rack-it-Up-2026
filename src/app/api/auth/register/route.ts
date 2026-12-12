import { z } from "zod";
import { fail, ok, toErrorResponse } from "@/lib/api/response";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

const registerSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(8).max(200),
  name: z.string().min(1).max(120).optional(),
});

/** Create an account and sign it in. */
export async function POST(request: Request) {
  try {
    const body = registerSchema.parse(await request.json());
    const email = body.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      return fail("An account with that email already exists.", 409, "EMAIL_TAKEN");
    }

    const user = await prisma.user.create({
      data: {
        email,
        name: body.name?.trim() || null,
        passwordHash: await hashPassword(body.password),
      },
      select: { id: true, email: true, name: true },
    });

    await startSession(user.id);
    return ok(user, 201);
  } catch (error) {
    return toErrorResponse(error);
  }
}
