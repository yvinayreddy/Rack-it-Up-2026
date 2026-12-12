# Architecture

An AI study planner for one student. Upload study material (and past papers),
get an ordered topic list, a deadline-based study plan, and a per-topic page with
the material, an AI tutor, exam questions, numericals and common exam mistakes.
Progress is tracked against the plan.

Status markers: **[Done]** implemented, **[Next]** planned.

## 1. Features

### Sources

- [Done] Add a source as an inline note, a file upload, or a URL reference
- [Next] Add several sources at once (multi-file upload, one batch status)
- [Next] Source kinds: `NOTES`, `TEXTBOOK`, `SLIDES`, `PAST_PAPER`, `URL`
- [Done] Plain text and notes extraction
- [Next] PDF text extraction and OCR for scanned pages
- [Done] Chunking and re-runnable processing (never duplicates chunks)
- [Done] Optional embeddings, best effort, failure recorded on the source
- [Next] Chunk tagging: `THEORY`, `EXAMPLE`, `QUESTION`, `NUMERICAL`

### Topics

- [Next] AI extracts topics from all sources
- [Next] Topics ordered by prerequisites
- [Next] Edit topics: reorder, merge, split, rename, delete
- [Next] Each topic links to the chunks it came from
- [Next] Estimated study time per topic

### Planning

- [Next] Inputs: deadline, hours per day, days off, weak topics
- [Next] Macro plan: all topics spread over the deadline with weekly milestones
- [Next] Micro plan: daily sessions per topic
- [Next] Automatic re-plan when the student falls behind
- [Next] Timeline / calendar view

### Topic page

- [Next] Material view: the source content for the topic, with highlights
- [Next] AI chat view, scoped to the topic, showing:
  - extracted key points
  - exam questions
  - numericals with step-by-step solutions
  - common exam mistakes
- [Done] Numbered citations `[1]`, `[2]` back to the material
- [Next] Mark topic as started or completed

### Progress

- [Next] Completion status per topic and overall percentage
- [Next] Planned vs actual, ahead or behind
- [Next] Time spent per topic
- [Next] Weekly progress dashboard

### Platform

- [Done] Authentication guard on API routes (single user, multi-user possible later)
- [Done] Local storage in dev, S3-compatible in production
- [Done] Swappable AI provider (any OpenAI-compatible endpoint)
- [Done] Unified API response envelope
- [Done] Central env handling, optional integrations reported as "not configured"
- [Done] Unit tests for pure logic

### Removed

Flashcards and standalone quiz are removed from the target experience. Practice
happens inside the topic chat, and "common exam mistakes" replaces flashcards.

## 2. Stack

| Area | Choice | Where it lives |
| --- | --- | --- |
| Frontend | Next.js 16 App Router, React 19, Tailwind CSS 4 | `src/app`, `src/components` |
| Backend | Next.js route handlers | `src/app/api` |
| Database | PostgreSQL 17 via Prisma | `prisma/schema.prisma`, `src/lib/db` |
| Vector search | pgvector on `SourceChunk.embedding` | `db/init/01-extensions.sql` |
| AI | Any OpenAI-compatible endpoint | `src/lib/ai` |
| File storage | `./uploads` in dev, S3-compatible in production | `src/lib/storage` |
| Extraction | Text now, PDF/OCR next | `src/lib/extraction` |
| Study logic | Topics, planning, questions, progress | `src/lib/study` |
| Tests | Vitest for pure logic, next to the module | `*.test.ts` |

Everything that talks to the outside world sits behind a small module in
`src/lib`, so a provider can be replaced without touching UI code.

## 3. Request flow

```text
Browser (React Server Components)
        |
        | fetch /api/*
        v
Route handler (src/app/api/**) -- auth guard --> requireUser()
        |
        +--> src/lib/db          Prisma / PostgreSQL
        +--> src/lib/ai          chat, embeddings, prompts, retrieval
        +--> src/lib/study       topics, planner, questions, progress
        +--> src/lib/storage     uploads
        +--> src/lib/extraction  source text
```

## 4. Data model

The current database also contains source, chat, quiz, flashcard, study-plan,
and progress models. The topic-oriented models below are the target planning
model and may be added incrementally.

| Model | Purpose | Key fields |
| --- | --- | --- |
| `Source` | One uploaded item | kind, title, extractedText, status, error |
| `SourceChunk` | A piece of a source | sourceId, text, chunkType, embedding |
| `Topic` | A unit of study | title, order, estimatedMinutes, status |
| `TopicChunk` | Links topics to chunks | topicId, chunkId |
| `Question` | Exam question or numerical | topicId, kind, origin, text, solution, sourceChunkId |
| `Mistake` | Common exam mistake | topicId, text, origin |
| `Plan` | One study plan | deadline, hoursPerDay, daysOff, createdAt |
| `PlanItem` | One scheduled session | planId, topicId, date, minutes, level, status |
| `TopicProgress` | Progress on a topic | topicId, startedAt, completedAt, minutesSpent |
| `ChatMessage` | Topic chat history | topicId, role, content, citations |

Target enums:

- `Source.kind`: `NOTES | TEXTBOOK | SLIDES | PAST_PAPER | URL`
- `Source.status`: `PENDING | PROCESSING | READY | FAILED`
- `SourceChunk.chunkType`: `THEORY | EXAMPLE | QUESTION | NUMERICAL`
- `Question.kind`: `THEORY | NUMERICAL`
- `Question.origin`: `FROM_MATERIAL | FROM_PAPER | AI_GENERATED`
- `PlanItem.status`: `PENDING | DONE | MISSED`

## 5. Ingestion pipeline

1. `POST /api/sources` accepts one or many items and stores each `Source` as
   `PENDING` (batch calls return one status per item).
2. `POST /api/sources/:id/process`:
   1. extract text (`src/lib/extraction`)
   2. chunk it (`chunkText`) and replace the `SourceChunk` rows
   3. tag each chunk as theory, example, question or numerical
   4. write embeddings if `AI_API_KEY` and `AI_EMBEDDING_MODEL` are set
      (best effort: provider failure is recorded on the source, chunks remain)
   5. set the source to `READY`
3. `POST /api/topics/generate` reads all `READY` sources, extracts topics,
   orders them by prerequisites, links chunks to topics, and estimates time.
   The student can edit the result afterwards.

Because extracted text stays on the `Source` row, every step can be re-run safely.

## 6. Planning engine

Pure logic in `src/lib/study/planner.ts`. It never imports Prisma.

- **Input:** ordered topics with estimated minutes, deadline, hours per day,
  days off, and weak topics (given extra time).
- **Macro plan:** assigns topics to weeks, ending before the deadline, with a
  revision buffer in the last week.
- **Micro plan:** splits each week into daily sessions that fit the hours per day.
- **Re-plan:** `POST /api/plans/:id/replan` keeps completed items, takes the
  remaining topics and remaining days, and rebuilds the schedule.
- If the topics cannot fit before the deadline, the planner reports the shortage
  and the extra hours per day needed instead of silently overloading days.

## 7. Topic page

**Material view.** The chunks linked to the topic, in source order, with source
name and page. Question and numerical chunks are marked.

**AI chat view.** Scoped to one topic. It opens with four sections, then
continues as a normal chat:

1. **Key points:** extracted from the topic's chunks.
2. **Exam questions:** priority rules below.
3. **Numericals:** priority rules below, with step-by-step solutions.
4. **Common exam mistakes:** errors usually made on that topic, generated from
   the topic material and past-paper questions.

### Question and numerical priority

1. Questions and numericals found in the student's material or past papers come
   first and are labeled "from your material" or "from paper".
2. If a topic has none, or too few, the AI generates more in the student's
   material style, including marks pattern, units and step layout.
3. Every question links to its topic and to the source chunk it came from or was
   based on.
4. Solutions that exist in the material are shown as written. Otherwise the AI
   solves them and marks the solution "AI-solved, verify".

### Grounding rules

- Explanations and key points use only retrieved excerpts, numbered `[1]`,
  `[2]`, and the model is told to cite them.
- Generated questions, numericals and mistakes must be based on the material
  and labeled as AI-generated.
- If retrieval finds no relevant material, the tutor says the material does not
  cover the question instead of inventing an answer.

## 8. Progress

- Marking a topic complete writes `TopicProgress` and updates matching
  `PlanItem` rows.
- The dashboard compares planned sessions against completed sessions per week
  and shows percent complete, time spent, and ahead or behind status.
- Missed sessions trigger a re-plan suggestion, not an automatic change.

## 9. API surface

Current routes are documented in `docs/api.md`. Target topic routes:

| Route | Purpose |
| --- | --- |
| `POST /api/sources` | Add one or many sources |
| `POST /api/sources/:id/process` | Extract, chunk, tag, embed |
| `POST /api/topics/generate` | Build the ordered topic list |
| `PATCH /api/topics/:id` | Rename, reorder, merge, split, complete |
| `GET /api/topics/:id` | Material, questions, mistakes, progress |
| `POST /api/plans` | Create macro and micro plan |
| `POST /api/plans/:id/replan` | Rebuild remaining schedule |
| `POST /api/chat` | Topic-scoped tutor message |
| `GET /api/progress` | Dashboard data |

## 10. Conventions

- One API envelope everywhere: `{ ok: true, data }` or
  `{ ok: false, error: { message, code } }` (`src/lib/api/response.ts`).
- Pure logic (chunking, similarity, planning, scoring) never imports Prisma.
- Secrets are read only through `src/lib/env.ts`. Optional integrations are
  reported as "not configured" instead of crashing the app.
- Prisma is accessed through the singleton in `src/lib/db/client.ts`.

## 11. Remaining work

1. Replace source-order retrieval in `src/app/api/chat/route.ts` with semantic
   pgvector retrieval.
2. Add PDF text extraction and OCR.
3. Add batch source upload and chunk tagging.
4. Add topic extraction, editing and prerequisite ordering.
5. Add the deadline planner and re-planning engine.
6. Add topic pages and the progress dashboard.
