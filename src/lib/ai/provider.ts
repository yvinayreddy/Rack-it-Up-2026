/**
 * Thin client for any OpenAI-compatible API (Oxlo.ai, OpenAI, Groq, a
 * self-hosted gateway, ...). Deliberately dependency-free: swapping providers
 * is a matter of changing AI_BASE_URL and the model names in .env.
 */
import { env, isAiConfigured } from "@/lib/env";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI is not configured. Set AI_API_KEY and AI_CHAT_MODEL in .env.");
    this.name = "AiNotConfiguredError";
  }
}

export class AiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AiRequestError";
  }
}

export interface ChatMessageInput {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
  model?: string;
  signal?: AbortSignal;
}

function baseUrl() {
  return (env.AI_BASE_URL ?? "https://api.oxlo.ai/v1").replace(/\/+$/, "");
}

function authHeaders() {
  if (!env.AI_API_KEY) throw new AiNotConfiguredError();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${env.AI_API_KEY}`,
  };
}

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new AiRequestError(
      `AI request failed (${response.status}): ${detail.slice(0, 500)}`,
      response.status,
    );
  }

  return (await response.json()) as T;
}

/** Single-turn completion. Returns the assistant message text. */
export async function chatComplete(
  messages: ChatMessageInput[],
  options: ChatOptions = {},
): Promise<string> {
  if (!isAiConfigured) throw new AiNotConfiguredError();

  const payload = await post<{
    choices?: { message?: { content?: string } }[];
  }>("/chat/completions", {
    model: options.model ?? env.AI_CHAT_MODEL,
    messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens,
  }, options.signal);

  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new AiRequestError("AI returned an empty response.", 502);
  return content;
}

/** Embed one or more strings. Order matches the input order. */
export async function embedTexts(
  inputs: string[],
  options: { model?: string; signal?: AbortSignal } = {},
): Promise<number[][]> {
  if (!env.AI_API_KEY) throw new AiNotConfiguredError();
  if (inputs.length === 0) return [];

  const payload = await post<{ data?: { embedding: number[] }[] }>("/embeddings", {
    model: options.model ?? env.AI_EMBEDDING_MODEL,
    input: inputs,
  }, options.signal);

  const embeddings = payload.data?.map((item) => item.embedding);
  if (!embeddings || embeddings.length !== inputs.length) {
    throw new AiRequestError("AI returned a mismatched number of embeddings.", 502);
  }
  return embeddings;
}

/**
 * Completion that must return JSON, validated against a schema.
 * Models occasionally wrap JSON in prose or fences, so we recover the object
 * before validating rather than trusting the raw string.
 */
export async function chatJson<T>(
  messages: ChatMessageInput[],
  schema: { parse: (value: unknown) => T },
  options: ChatOptions = {},
): Promise<T> {
  const raw = await chatComplete(
    [
      ...messages,
      {
        role: "system",
        content: "Respond with a single valid JSON value and no commentary.",
      },
    ],
    { ...options, temperature: options.temperature ?? 0.2 },
  );

  return schema.parse(parseJsonLoosely(raw));
}

/** Pull the first JSON object or array out of a model response. */
export function parseJsonLoosely(raw: string): unknown {
  const trimmed = raw.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    return JSON.parse(withoutFence);
  } catch {
    const start = withoutFence.search(/[[{]/);
    const end = Math.max(withoutFence.lastIndexOf("}"), withoutFence.lastIndexOf("]"));
    if (start === -1 || end <= start) {
      throw new AiRequestError("AI response did not contain JSON.", 502);
    }
    return JSON.parse(withoutFence.slice(start, end + 1));
  }
}
