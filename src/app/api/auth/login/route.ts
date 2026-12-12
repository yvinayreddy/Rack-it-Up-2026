import { z } from "zod";
import { fail, ok, toErrorResponse } from "@/lib/api/response";
import { verifyPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
});

/**
 * A syntactically valid hash with no matching password. Verifying against it
 * when the account does not exist keeps the response time for "unknown email"
 * and "wrong password" indistinguishable.
 */
const DUMMY_HASH =
  "scrypt$0000000000000000000000000000000000000000000000000000000000000000$" +
  "0".repeat(128);

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const email = body.email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, passwordHash: true },
    });

    const valid = await verifyPassword(body.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) {
      return fail("Email or password is incorrect.", 401, "INVALID_CREDENTIALS");
    }

    await startSession(user.id);
    return ok({ id: user.id, email: user.email, name: user.name });
  } catch (error) {
    return toErrorResponse(error);
  }
}
