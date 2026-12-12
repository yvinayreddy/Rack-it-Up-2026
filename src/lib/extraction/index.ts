/**
 * Source text extraction.
 *
 * Plain text, markdown and CSV work today. PDF/OCR and media transcription are
 * the remaining pieces of the ingestion pipeline; each throws a typed error so
 * the API can report "not supported yet" instead of failing silently.
 */
import type { SourceKind } from "@/lib/shared/types";

export class ExtractionUnavailableError extends Error {
  constructor(
    message: string,
    readonly kind: SourceKind,
  ) {
    super(message);
    this.name = "ExtractionUnavailableError";
  }
}

export interface ExtractedDocument {
  text: string;
  pageCount?: number;
}

export interface ExtractInput {
  buffer: Buffer;
  mimeType: string;
  kind: SourceKind;
  filename?: string;
}

const TEXT_MIME_TYPES = [
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
];

export async function extractText(input: ExtractInput): Promise<ExtractedDocument> {
  if (input.kind === "NOTE") {
    return { text: input.buffer.toString("utf8") };
  }

  if (TEXT_MIME_TYPES.includes(input.mimeType)) {
    return { text: input.buffer.toString("utf8") };
  }

  switch (input.kind) {
    case "PDF":
    case "DOCUMENT":
    case "SLIDE":
      // TODO(ingestion): parse with a PDF/DOCX library and fall back to OCR
      // when the document has no text layer.
      throw new ExtractionUnavailableError(
        "Document parsing is not wired up yet. Add a PDF/DOCX extractor in src/lib/extraction.",
        input.kind,
      );

    case "WEB":
      // TODO(ingestion): fetch the URL and run readability extraction.
      throw new ExtractionUnavailableError(
        "Web extraction is not wired up yet. Fetch the page and strip it to readable text.",
        input.kind,
      );

    case "VIDEO":
    case "AUDIO":
      // TODO(ingestion): fetch the transcript, or call the transcription API
      // when TRANSCRIPTION_API_KEY is set.
      throw new ExtractionUnavailableError(
        "Media transcription is not wired up yet. Set TRANSCRIPTION_API_KEY and add the pipeline.",
        input.kind,
      );

    default:
      throw new ExtractionUnavailableError(`Unsupported source kind: ${input.kind}`, input.kind);
  }
}
