# API reference

All routes use the same JSON envelope:

```json
{ "ok": true, "data": {} }
{ "ok": false, "error": { "message": "...", "code": "..." } }
```

Every route except `/api/health` and `/api/auth/*` requires a session cookie.
Register or log in first; those routes set an `httpOnly` cookie that the browser
sends automatically.

```bash
curl -c cookies.txt -X POST http://localhost:3000/api/auth/register \
  -H "content-type: application/json" \
  -d '{"email":"you@example.com","password":"at-least-8-chars","name":"Your Name"}'

curl -b cookies.txt http://localhost:3000/api/sources
```

## Route summary

| Method | Route | Purpose | Requirements |
| --- | --- | --- | --- |
| GET | `/api/health` | Liveness and integration status | None |
| POST | `/api/auth/register` | Create an account and start a session | Valid email and password |
| POST | `/api/auth/login` | Start a session | Valid credentials |
| POST | `/api/auth/logout` | Clear the session cookie | Session |
| GET | `/api/sources` | List sources and chunk counts | Session |
| POST | `/api/sources` | Create a source from JSON or multipart data | Session |
| GET | `/api/sources/:id` | Read one source and its chunks | Session |
| DELETE | `/api/sources/:id` | Delete a source and its stored file | Session |
| POST | `/api/sources/:id/process` | Chunk text and optionally create embeddings | Session |
| POST | `/api/chat` | Grounded tutor answer with citations | Session and AI chat config |
| POST | `/api/quiz` | Generate a quiz from a source | Session and AI chat config |
| PUT | `/api/quiz` | Submit answers and store a graded attempt | Session |
| GET | `/api/flashcards` | List cards due now | Session |
| POST | `/api/flashcards` | Generate cards from a source | Session and AI chat config |
| PUT | `/api/flashcards` | Review a card and update spaced repetition | Session |
| GET | `/api/plan` | List study plans and tasks | Session |
| POST | `/api/plan` | Generate a study plan | Session and AI chat config |
| GET | `/api/insights` | Aggregated mastery and attempt history | Session |

## Error codes

| Code | Status | Meaning |
| --- | --- | --- |
| `VALIDATION_ERROR` | 422 | The request body or query failed validation |
| `UNAUTHENTICATED` | 401 | No session or an expired session |
| `INVALID_CREDENTIALS` | 401 | Email or password is wrong |
| `EMAIL_TAKEN` | 409 | The account email already exists |
| `NOT_FOUND` | 404 | The row does not exist or belongs to another user |
| `NO_TEXT` | 409 | The source has no extracted text to process |
| `EMPTY_TEXT` | 422 | Extraction produced nothing usable |
| `EMPTY_FILE` | 422 | The uploaded file has no bytes |
| `FILE_TOO_LARGE` | 413 | Upload exceeds 25 MB |
| `AI_NOT_CONFIGURED` | 503 | `AI_API_KEY` or `AI_CHAT_MODEL` is unset |
| `AI_REQUEST_FAILED` | 502 | The provider rejected the request or returned invalid output |
| `EXTRACTION_UNAVAILABLE` | 501 | The source kind has no extractor yet |
| `NOT_IMPLEMENTED` | 501 | A feature is scaffolded but not implemented |
| `INTERNAL_ERROR` | 500 | An unexpected server error occurred |

## Authentication

### `POST /api/auth/register`

Request:

```json
{
  "email": "you@example.com",
  "password": "at-least-8-chars",
  "name": "Your Name"
}
```

Creates the account and sets the session cookie.

### `POST /api/auth/login`

```json
{
  "email": "you@example.com",
  "password": "at-least-8-chars"
}
```

### `POST /api/auth/logout`

Clears the session cookie. The response is the standard success envelope.

## Sources

### `GET /api/sources`

Query parameters:

| Parameter | Type | Default | Meaning |
| --- | --- | --- | --- |
| `status` | `PENDING`, `PROCESSING`, `READY`, `FAILED` | all | Filter by status |
| `limit` | integer 1-100 | 50 | Page size |
| `offset` | integer >= 0 | 0 | Page offset |

Returns `items`, `total`, `limit`, and `offset`.

### `POST /api/sources`

Create a source from a pasted note or URL reference:

```bash
curl -b cookies.txt -X POST http://localhost:3000/api/sources \
  -H "content-type: application/json" \
  -d '{
    "title": "Cell biology",
    "kind": "NOTE",
    "text": "Mitochondria produce ATP."
  }'
```

Supported kinds: `PDF`, `DOCUMENT`, `SLIDE`, `WEB`, `VIDEO`, `AUDIO`, `NOTE`.
The JSON form accepts `title`, `kind`, optional `text`, `sourceUrl`, and
`mimeType`. Provide `text` or `sourceUrl`.

Upload a file with multipart form data:

```bash
curl -b cookies.txt -X POST http://localhost:3000/api/sources \
  -F "file=@notes.md" \
  -F "title=Photosynthesis"
```

The kind is inferred from `kind`, MIME type, or filename when omitted.
Uploads are capped at 25 MB. The source is stored as `PENDING` with extracted
text when extraction succeeds.

### `GET /api/sources/:id`

Returns source metadata, `textLength`, `chunkCount`, and chunks in ordinal order.
The full `extractedText` field is not returned.

### `DELETE /api/sources/:id`

Deletes the database row, cascaded chunks and dependent rows, plus the stored
upload when one exists.

### `POST /api/sources/:id/process`

Replaces the source chunks from `extractedText`, calculates token counts, and
marks the source `READY`. It is safe to call repeatedly.

If AI and embedding configuration are present, vectors are written to
`SourceChunk.embedding`. Embedding failure is returned as `embeddingError` and
recorded on the source while chunks remain available.

Example response:

```json
{
  "ok": true,
  "data": {
    "id": "...",
    "status": "READY",
    "chunkCount": 4,
    "embedded": true,
    "embeddingError": null
  }
}
```

## AI tutor

### `POST /api/chat`

```json
{
  "sessionId": "optional-existing-session-id",
  "sourceId": "optional-source-id",
  "question": "Explain ATP synthesis.",
  "style": "plain"
}
```

`style` accepts `plain` or `detailed`. If `sessionId` is omitted, a chat session
is created. The selected source scopes retrieval; without `sourceId`, chunks
from the user's sources are candidates.

Retrieval currently ranks up to 40 source chunks in source order and sends the
top six to the provider. Semantic pgvector retrieval is planned. The response
contains `sessionId` and `answer`.

## Quiz

### `POST /api/quiz`

```json
{
  "sourceId": "...",
  "count": 10,
  "difficulty": "MEDIUM"
}
```

`count` is 1-20 and defaults to a provider implementation default. `difficulty`
accepts `EASY`, `MEDIUM`, or `HARD`. Returns the stored quiz and questions.

### `PUT /api/quiz`

```json
{
  "quizId": "...",
  "answers": {
    "question-id": "answer"
  }
}
```

Creates a completed `QuizAttempt` and returns the attempt ID, score, max score,
and scoring details.

## Flashcards

### `GET /api/flashcards`

Returns up to 50 cards whose `dueAt` is now or earlier.

### `POST /api/flashcards`

```json
{
  "sourceId": "...",
  "count": 20
}
```

`count` is 1-40. Cards are stored immediately and return the created count.

### `PUT /api/flashcards`

```json
{
  "cardId": "...",
  "quality": 4
}
```

`quality` is 0-5. The response contains the updated card ID, due date, and
interval.

Flashcards remain available in the current implementation; the target topic
experience in `docs/architecture.md` removes standalone flashcards.

## Study plans

### `GET /api/plan`

Returns up to 10 plans, newest first, with tasks ordered by due date.

### `POST /api/plan`

```json
{
  "goal": "Prepare for the biology exam",
  "topics": ["Cell biology", "Genetics"],
  "days": 14,
  "minutesPerDay": 60
}
```

`topics`, `days`, and `minutesPerDay` are optional. Creates a plan and its tasks.

## Insights

### `GET /api/insights`

Returns:

- source count
- due card count
- average completed quiz percentage
- 20 most recent completed attempts
- three weakest recorded topic progress rows
