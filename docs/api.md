# API reference

All routes return the same envelope:

```json
{ "ok": true, "data": { } }
{ "ok": false, "error": { "message": "…", "code": "…" } }
```

Every route except `/api/health` and the `/api/auth/*` routes requires a session
cookie. Register or log in first; those routes set an `httpOnly` cookie that a
browser then sends automatically.

```bash
curl -c cookies.txt -X POST http://localhost:3000/api/auth/register \
  -H "content-type: application/json" \
  -d '{"email":"you@example.com","password":"at-least-8-chars"}'

curl -b cookies.txt http://localhost:3000/api/sources
```

| Method | Route | Purpose | Status |
| --- | --- | --- | --- |
| GET | `/api/health` | Liveness plus which integrations are configured | Ready |
| POST | `/api/auth/register` | Create an account and start a session | Ready |
| POST | `/api/auth/login` | Start a session for existing credentials | Ready |
| POST | `/api/auth/logout` | Clear the session cookie | Ready |
| GET | `/api/sources` | List the user's sources with chunk counts | Ready |
| POST | `/api/sources` | Create a source from a note or upload reference | Ready |
| GET | `/api/sources/:id` | One source with its chunks | Ready |
| DELETE | `/api/sources/:id` | Delete a source and its chunks | Ready |
| POST | `/api/sources/:id/process` | Chunk the extracted text and mark it ready | Ready |
| POST | `/api/chat` | Grounded tutor answer with citations | Ready (needs auth + AI) |
| POST | `/api/quiz` | Generate a quiz from a source | Ready (needs auth + AI) |
| PUT | `/api/quiz` | Submit answers, store a graded attempt | Ready (needs auth) |
| GET | `/api/flashcards` | Cards due now | Ready (needs auth) |
| POST | `/api/flashcards` | Generate cards from a source | Ready (needs auth + AI) |
| PUT | `/api/flashcards` | Rate recall and reschedule | Ready (needs auth) |
| GET | `/api/plan` | Study plans with tasks | Ready (needs auth) |
| POST | `/api/plan` | Generate a study plan | Ready (needs auth + AI) |
| GET | `/api/insights` | Aggregated mastery and attempt history | Ready (needs auth) |

## Error codes

| Code | Status | Meaning |
| --- | --- | --- |
| `VALIDATION_ERROR` | 422 | The request body failed its Zod schema |
| `UNAUTHENTICATED` | 401 | No session, or the session expired |
| `INVALID_CREDENTIALS` | 401 | Email or password is wrong |
| `EMAIL_TAKEN` | 409 | An account with that email already exists |
| `NOT_FOUND` | 404 | The row does not exist or belongs to another user |
| `NO_TEXT` | 409 | The source has no extracted text to process |
| `EMPTY_TEXT` | 422 | Extraction produced nothing usable |
| `EMPTY_FILE` | 422 | The uploaded file has no bytes |
| `FILE_TOO_LARGE` | 413 | Upload is over the 25 MB limit |
| `AI_NOT_CONFIGURED` | 503 | `AI_API_KEY` / `AI_CHAT_MODEL` are unset |
| `AI_REQUEST_FAILED` | 502 | The provider rejected the request or returned nothing usable |
| `EXTRACTION_UNAVAILABLE` | 501 | That source kind has no extractor yet |
| `NOT_IMPLEMENTED` | 501 | Feature is scaffolded but not built |
| `INTERNAL_ERROR` | 500 | Unexpected server error (logged) |

## Sources

`GET /api/sources` accepts `status` (`PENDING`, `PROCESSING`, `READY`, `FAILED`),
`limit` (1-100, default 50) and `offset` (default 0):

```json
{
  "ok": true,
  "data": {
    "items": [
      { "id": "…", "title": "Cell biology", "kind": "NOTE", "status": "READY",
        "sourceUrl": null, "error": null, "createdAt": "…", "chunkCount": 4 }
    ],
    "total": 1,
    "limit": 50,
    "offset": 0
  }
}
```

`POST /api/sources` takes either JSON or a multipart upload:

```bash
# A pasted note
curl -b cookies.txt -X POST http://localhost:3000/api/sources \
  -H "content-type: application/json" \
  -d '{"title":"Cell biology","kind":"NOTE","text":"Mitochondria produce ATP."}'

# A file (kind is inferred from the MIME type and filename when omitted)
curl -b cookies.txt -X POST http://localhost:3000/api/sources \
  -F "file=@notes.md" -F "title=Photosynthesis"
```

A source is created with status `PENDING` and the extracted text stored on the
row. Call `POST /api/sources/:id/process` to split that text into
`SourceChunk` rows and flip it to `READY`; the step is re-runnable and replaces
the previous chunks. Embeddings are written when `AI_API_KEY` and
`AI_EMBEDDING_MODEL` are set; a provider failure is reported in the response as
`embeddingError` and recorded on the source rather than discarding the chunks.

`DELETE /api/sources/:id` removes the row, its chunks through the cascade, and
the stored original if one was uploaded.


## Example

```bash
curl http://localhost:3000/api/health
```

```json
{
  "ok": true,
  "data": {
    "status": "ok",
    "time": "2026-01-01T09:00:00.000Z",
    "integrations": { "ai": false, "storage": "local", "transcription": false }
  }
}
```
