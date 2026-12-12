/**
 * Retrieval helpers for source-grounded answers.
 *
 * Everything here is pure so it can be unit tested without a database or an
 * AI provider. Database access lives in the API routes.
 */
import { estimateTokens } from "@/lib/shared/utils";

export interface Chunk {
  id: string;
  sourceId: string;
  sourceTitle: string;
  content: string;
  page?: number;
}

export interface ScoredChunk extends Chunk {
  score: number;
}

/**
 * Split text into overlapping chunks on paragraph boundaries.
 * Overlap keeps sentences that straddle a boundary retrievable.
 */
export function chunkText(
  text: string,
  options: { maxTokens?: number; overlapTokens?: number } = {},
): string[] {
  const maxTokens = options.maxTokens ?? 500;
  const overlapTokens = options.overlapTokens ?? 60;

  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current: string[] = [];
  let currentTokens = 0;

  const flush = () => {
    if (current.length === 0) return;
    chunks.push(current.join("\n\n"));
    // Carry the tail of the previous chunk forward for context continuity.
    const carried: string[] = [];
    let carriedTokens = 0;
    for (let i = current.length - 1; i >= 0 && carriedTokens < overlapTokens; i -= 1) {
      carried.unshift(current[i]);
      carriedTokens += estimateTokens(current[i]);
    }
    current = carried;
    currentTokens = carriedTokens;
  };

  for (const paragraph of paragraphs) {
    const tokens = estimateTokens(paragraph);

    // A single oversized paragraph is split by sentence, then by hard slice.
    if (tokens > maxTokens) {
      flush();
      for (const piece of splitOversized(paragraph, maxTokens)) {
        chunks.push(piece);
      }
      current = [];
      currentTokens = 0;
      continue;
    }

    if (currentTokens + tokens > maxTokens) flush();
    current.push(paragraph);
    currentTokens += tokens;
  }

  flush();
  return dedupe(chunks);
}

function splitOversized(paragraph: string, maxTokens: number): string[] {
  const sentences = paragraph.match(/[^.!?]+[.!?]*/g) ?? [paragraph];
  const pieces: string[] = [];
  let buffer = "";

  for (const sentence of sentences) {
    if (estimateTokens(buffer + sentence) > maxTokens && buffer) {
      pieces.push(buffer.trim());
      buffer = "";
    }
    buffer += sentence;
  }
  if (buffer.trim()) pieces.push(buffer.trim());
  return pieces;
}

function dedupe(values: string[]): string[] {
  return [...new Set(values.filter((value) => value.trim().length > 0))];
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Rank chunks by similarity and keep the best few. */
export function rankChunks(
  queryEmbedding: number[],
  candidates: { chunk: Chunk; embedding: number[] }[],
  options: { limit?: number; minScore?: number } = {},
): ScoredChunk[] {
  const limit = options.limit ?? 6;
  const minScore = options.minScore ?? 0;

  return candidates
    .map(({ chunk, embedding }) => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, embedding),
    }))
    .filter((chunk) => chunk.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Build the numbered excerpt block the model cites as [1], [2], ...
 * Numbering is 1-based to match the prompt instructions.
 */
export function buildContext(chunks: Chunk[]): string {
  return chunks
    .map((chunk, index) => {
      const where = chunk.page ? ` (${chunk.sourceTitle}, p.${chunk.page})` : ` (${chunk.sourceTitle})`;
      return `[${index + 1}]${where}\n${chunk.content}`;
    })
    .join("\n\n---\n\n");
}
