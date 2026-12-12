import { randomUUID } from "node:crypto";
import { z } from "zod";
import { fail, ok, toErrorResponse, unauthorized } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { extractText } from "@/lib/extraction";
import { putObject } from "@/lib/storage";
import type { SourceKind, SourceStatus } from "@/lib/shared/types";

export const dynamic = "force-dynamic";

const KINDS = ["PDF", "DOCUMENT", "SLIDE", "WEB", "VIDEO", "AUDIO", "NOTE"] as const;

/** Uploads larger than this are rejected before anything is written. */
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/** A request the caller can fix, as opposed to a bug in the handler. */
class InvalidRequestError extends Error {
  constructor(
    message: string,
    readonly status = 422,
    readonly code = "VALIDATION_ERROR",
  ) {
    super(message);
    this.name = "InvalidRequestError";
  }
}

const listQuerySchema = z.object({
  status: z.enum(["PENDING", "PROCESSING", "READY", "FAILED"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

const jsonBodySchema = z
  .object({
    title: z.string().min(1).max(200),
    kind: z.enum(KINDS),
    text: z.string().optional(),
    sourceUrl: z.url().optional(),
    mimeType: z.string().max(200).optional(),
  })
  .refine((body) => Boolean(body.text?.trim()) || Boolean(body.sourceUrl), {
    message: "Provide `text` or `sourceUrl`.",
    path: ["text"],
  });

/** List the caller's sources, newest first, with a chunk count for each. */
export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const params = new URL(request.url).searchParams;

    const query = listQuerySchema.parse({
      status: params.get("status") ?? undefined,
      limit: params.get("limit") ?? undefined,
      offset: params.get("offset") ?? undefined,
    });

    const where: { userId: string; status?: SourceStatus } = { userId: user.id };
    if (query.status) where.status = query.status;

    const [total, sources] = await prisma.$transaction([
      prisma.source.count({ where }),
      prisma.source.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: query.offset,
        take: query.limit,
        select: {
          id: true,
          title: true,
          kind: true,
          status: true,
          sourceUrl: true,
          error: true,
          createdAt: true,
          _count: { select: { chunks: true } },
        },
      }),
    ]);

    return ok({
      items: sources.map(({ _count, ...source }) => ({ ...source, chunkCount: _count.chunks })),
      total,
      limit: query.limit,
      offset: query.offset,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    return toErrorResponse(error);
  }
}

/**
 * Create a source.
 *
 * Accepts either JSON (a pasted note, or a URL reference) or a multipart
 * upload. Both paths run the text through the same extractor, so a format with
 * no extractor yet answers 501 EXTRACTION_UNAVAILABLE instead of quietly
 * creating an empty source. The extracted text is stored on the row and is
 * chunked by POST /api/sources/:id/process.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = await readCreateInput(request);

    const extracted = await extractText({
      buffer: input.buffer,
      // An empty MIME type stops the extractor treating a URL reference as
      // already-decoded text, so it reaches the per-kind branch instead.
      mimeType: input.mimeType ?? "",
      kind: input.kind,
      filename: input.filename,
    });

    const text = extracted.text.trim();
    if (!text) {
      return fail("No text could be extracted from that input.", 422, "EMPTY_TEXT");
    }

    // Keep the original bytes: a parse that fails today can be retried once the
    // extractor lands, without asking the user to upload again.
    const storageKey = input.file
      ? await storeUpload(user.id, input.filename, input.file)
      : null;

    const source = await prisma.source.create({
      data: {
        userId: user.id,
        title: input.title,
        kind: input.kind,
        mimeType: input.mimeType ?? null,
        sizeBytes: input.sizeBytes,
        sourceUrl: input.sourceUrl,
        storageKey,
        extractedText: text,
        status: "PENDING",
      },
      select: { id: true, title: true, kind: true, status: true, createdAt: true },
    });

    return ok({ ...source, chunkCount: 0, textLength: text.length }, 201);
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthenticatedError") return unauthorized();
    if (error instanceof InvalidRequestError) return fail(error.message, error.status, error.code);
    return toErrorResponse(error);
  }
}

interface CreateInput {
  title: string;
  kind: SourceKind;
  /** Absent for a URL reference, which has no bytes until it is fetched. */
  mimeType?: string;
  sourceUrl?: string;
  buffer: Buffer;
  sizeBytes?: number;
  filename?: string;
  /** Set only for multipart uploads, which are also persisted to storage. */
  file?: Buffer;
}

async function readCreateInput(request: Request): Promise<CreateInput> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) return readMultipartInput(request);
  return readJsonInput(request);
}

async function readJsonInput(request: Request): Promise<CreateInput> {
  const body = jsonBodySchema.parse(await request.json());

  const hasText = Boolean(body.text?.trim());

  return {
    title: body.title.trim(),
    kind: body.kind,
    // Only inline text is already readable. A URL reference has no bytes yet,
    // so it must not carry a text MIME type.
    mimeType: body.mimeType ?? (hasText ? "text/plain" : undefined),
    sourceUrl: body.sourceUrl,
    buffer: Buffer.from(body.text ?? "", "utf8"),
  };
}

async function readMultipartInput(request: Request): Promise<CreateInput> {
  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    throw new InvalidRequestError("Send the file as a `file` form field.");
  }
  if (file.size === 0) {
    throw new InvalidRequestError("That file is empty.", 422, "EMPTY_FILE");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new InvalidRequestError(
      `Files larger than ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB are not supported yet.`,
      413,
      "FILE_TOO_LARGE",
    );
  }

  const filename = file.name || "upload";
  const mimeType = file.type || "application/octet-stream";
  const title = form.get("title");
  const kind = form.get("kind");
  const buffer = Buffer.from(await file.arrayBuffer());

  return {
    title:
      typeof title === "string" && title.trim()
        ? title.trim().slice(0, 200)
        : titleFromFilename(filename),
    kind: isSourceKind(kind) ? kind : kindFromMime(mimeType, filename),
    mimeType,
    buffer,
    sizeBytes: file.size,
    filename,
    file: buffer,
  };
}

function isSourceKind(value: FormDataEntryValue | null): value is SourceKind {
  return typeof value === "string" && (KINDS as readonly string[]).includes(value);
}

function titleFromFilename(filename: string) {
  const base = filename.split(/[\\/]/).pop() ?? filename;
  const withoutExtension = base.replace(/\.[^.]+$/, "");
  return (withoutExtension || base || "Untitled").slice(0, 200);
}

/** Best guess from the browser-reported MIME type, then the extension. */
function kindFromMime(mimeType: string, filename: string): SourceKind {
  const mime = mimeType.toLowerCase();
  if (mime === "application/pdf") return "PDF";
  if (mime.startsWith("audio/")) return "AUDIO";
  if (mime.startsWith("video/")) return "VIDEO";
  if (["text/plain", "text/markdown", "text/csv", "application/json"].includes(mime)) return "NOTE";
  if (mime.includes("presentation") || mime.includes("powerpoint")) return "SLIDE";
  if (mime.includes("word") || mime.includes("officedocument")) return "DOCUMENT";

  const extension = filename.toLowerCase().split(".").pop() ?? "";
  if (extension === "pdf") return "PDF";
  if (["ppt", "pptx", "key"].includes(extension)) return "SLIDE";
  if (["doc", "docx", "odt", "rtf"].includes(extension)) return "DOCUMENT";
  if (["mp3", "wav", "m4a", "ogg", "flac"].includes(extension)) return "AUDIO";
  if (["mp4", "mov", "webm", "mkv"].includes(extension)) return "VIDEO";
  if (["txt", "md", "csv", "json"].includes(extension)) return "NOTE";
  return "DOCUMENT";
}

/** Objects are namespaced per user so one account can never read another's key. */
async function storeUpload(userId: string, filename: string | undefined, bytes: Buffer) {
  const extension = filename?.toLowerCase().match(/\.[a-z0-9]{1,8}$/)?.[0] ?? "";
  const key = `${userId}/${randomUUID()}${extension}`;
  await putObject(key, bytes);
  return key;
}
