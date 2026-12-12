import { z } from "zod";

/**
 * Server-side environment contract.
 *
 * Optional values are typed as possibly-undefined on purpose: features that
 * depend on them (AI, object storage, transcription) check at runtime and
 * return a clear "not configured" error instead of crashing the whole app.
 */
const serverSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(1).default("dev-only-secret-replace-before-deploying"),

  AI_API_KEY: z.string().optional(),
  AI_BASE_URL: z.string().optional(),
  AI_CHAT_MODEL: z.string().optional(),
  AI_EMBEDDING_MODEL: z.string().optional(),
  AI_EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(1536),

  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),

  TRANSCRIPTION_API_KEY: z.string().optional(),
});

const parsed = serverSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${issues}`);
}

export const env = parsed.data;

export const publicEnv = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
};

export const isAiConfigured = Boolean(env.AI_API_KEY && env.AI_CHAT_MODEL);
export const isStorageConfigured = Boolean(
  env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY,
);
export const isTranscriptionConfigured = Boolean(env.TRANSCRIPTION_API_KEY);
