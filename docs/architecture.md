# Architecture

## Stack

| Area | Choice | Where it lives |
| --- | --- | --- |
| Frontend | Next.js 16 App Router, React 19, Tailwind CSS 4 | `src/app`, `src/components` |
| Backend | Next.js route handlers (`src/app/api/**`) | `src/app/api` |
| Database | PostgreSQL 17 via Prisma | `prisma/schema.prisma`, `src/lib/db` |
| Vector search | pgvector (`vector(1536)` on `SourceChunk`) | `db/init/01-extensions.sql` |
| AI generation | Any OpenAI-compatible endpoint | `src/lib/ai` |
| File storage | Local `./uploads` in dev, S3-compatible in production | `src/lib/storage` |
| Document processing | `src/lib/extraction` (text ready, PDF/OCR pending) | `src/lib/extraction` |
| Testing | Vitest for pure logic | `*.test.ts` next to the module |

Everything that talks to the outside world sits behind a small module in `src/lib`
so a provider can be replaced without touching UI code.

## Request flow

```text
Browser (React Server Components)
        |
        |  fetch /api/*
        v
Route handler (src/app/api/**)  -- auth guard -->  requireUser()
        |
        +--> src/lib/db        Prisma / PostgreSQL
        +--> src/lib/ai        chat, embeddings, prompts, retrieval
        +--> src/lib/study     quiz, plan, flashcards, scoring
        +--> src/lib/storage   uploads
        +--> src/lib/extraction source text
```

## Ingestion pipeline

1. `POST /api/sources` extracts the text (inline note, upload, or URL reference)
   and stores the `Source` row with `extractedText`, status `PENDING`.
2. Extraction lives in `src/lib/extraction`: notes and plain text work today,
   every other kind throws a typed `ExtractionUnavailableError` (501).
3. `POST /api/sources/:id/process` chunks `extractedText` with `chunkText`,
   replaces the `SourceChunk` rows, and flips the source to `READY`. Because the
   text is kept on the row, the step is re-runnable and never duplicates chunks.
4. When `AI_API_KEY` and `AI_EMBEDDING_MODEL` are set, that same step writes the
   vectors to `SourceChunk.embedding`. It is best effort: a provider failure is
   recorded on the source instead of discarding the chunks. Replacing the
   ordering fallback in `src/app/api/chat/route.ts` with a pgvector similarity
   query is the remaining step.
## Grounding rules

- Answers may only use retrieved excerpts.
- Excerpts are numbered `[1]`, `[2]`, ... and the model is told to cite them.
- If retrieval returns nothing relevant, the tutor says the material does not
  cover the question instead of inventing an answer.

## Conventions

- One API envelope everywhere: `{ ok: true, data }` or `{ ok: false, error }`
  (`src/lib/api/response.ts`).
- Pure logic (scoring, chunking, similarity) never imports Prisma, so it is
  unit-testable and reusable from background jobs.
- Secrets are read only through `src/lib/env.ts`. Optional integrations are
  reported as "not configured" rather than crashing the app.
- Prisma is accessed through the singleton in `src/lib/db/client.ts`.
