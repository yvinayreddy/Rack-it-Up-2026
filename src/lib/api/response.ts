import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiNotConfiguredError, AiRequestError } from "@/lib/ai/provider";
import { ExtractionUnavailableError } from "@/lib/extraction";

/** Every API route answers with the same envelope: { ok, data | error }. */

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true as const, data }, { status });
}

export function fail(message: string, status = 400, code?: string) {
  return NextResponse.json({ ok: false as const, error: { message, code } }, { status });
}

export function unauthorized() {
  return fail("Not authenticated. Sign-in is not implemented yet.", 401, "UNAUTHENTICATED");
}

export function notImplemented(feature: string, hint?: string) {
  return fail(
    hint ? `${feature} is not implemented yet. ${hint}` : `${feature} is not implemented yet.`,
    501,
    "NOT_IMPLEMENTED",
  );
}

/** Map known error types onto sensible status codes. */
export function toErrorResponse(error: unknown) {
  if (error instanceof ZodError) {
    return fail(error.issues.map((issue) => issue.message).join("; "), 422, "VALIDATION_ERROR");
  }
  if (error instanceof AiNotConfiguredError) {
    return fail(error.message, 503, "AI_NOT_CONFIGURED");
  }
  if (error instanceof AiRequestError) {
    return fail(error.message, 502, "AI_REQUEST_FAILED");
  }
  if (error instanceof ExtractionUnavailableError) {
    return fail(error.message, 501, "EXTRACTION_UNAVAILABLE");
  }

  const message = error instanceof Error ? error.message : "Unexpected server error.";
  console.error("[api]", error);
  return fail(message, 500, "INTERNAL_ERROR");
}
