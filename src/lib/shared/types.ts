/**
 * Shared domain types.
 *
 * Prisma generates its own model types, but the UI and API layers work with
 * these narrower DTOs so that adding a database column never silently changes
 * a component's contract.
 */

export type SourceKind = "PDF" | "DOCUMENT" | "SLIDE" | "WEB" | "VIDEO" | "AUDIO" | "NOTE";

export type SourceStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export type QuestionKind = "MULTIPLE_CHOICE" | "SHORT_ANSWER" | "LONG_ANSWER" | "CODE";

export type ChatRole = "USER" | "ASSISTANT" | "SYSTEM";

export interface SourceSummary {
  id: string;
  title: string;
  kind: SourceKind;
  status: SourceStatus;
  createdAt: string;
  chunkCount?: number;
}

export interface Citation {
  sourceId: string;
  sourceTitle: string;
  chunkId?: string;
  page?: number;
  snippet?: string;
}

export interface ChatMessageDto {
  id: string;
  role: ChatRole;
  content: string;
  citations: Citation[];
  createdAt: string;
}

export interface QuizQuestionDto {
  id: string;
  ordinal: number;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  answer: string;
  explanation?: string;
}

export interface FlashcardDto {
  id: string;
  front: string;
  back: string;
  dueAt: string;
}

export interface StudyTaskDto {
  id: string;
  title: string;
  topic?: string;
  estimatedMinutes: number;
  dueAt?: string;
  status: "TODO" | "DONE" | "SKIPPED";
}

export interface TopicProgressDto {
  topic: string;
  mastery: number;
  minutesStudied: number;
  lastReviewedAt?: string;
}

/** Uniform API envelope so clients have one shape to parse. */
export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; code?: string } };
