import { ok } from "@/lib/api/response";
import { isAiConfigured, isStorageConfigured, isTranscriptionConfigured } from "@/lib/env";
import { storageBackend } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Liveness probe plus a report of which optional integrations are wired up. */
export async function GET() {
  return ok({
    status: "ok",
    time: new Date().toISOString(),
    integrations: {
      ai: isAiConfigured,
      storage: isStorageConfigured ? "s3" : storageBackend(),
      transcription: isTranscriptionConfigured,
    },
  });
}
