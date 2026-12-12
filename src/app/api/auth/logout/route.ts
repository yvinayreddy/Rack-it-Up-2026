import { ok, toErrorResponse } from "@/lib/api/response";
import { endSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** Clear the session cookie. Safe to call when already signed out. */
export async function POST() {
  try {
    await endSession();
    return ok({ signedOut: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
