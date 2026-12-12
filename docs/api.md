# API reference

All routes return the same envelope:

```json
{ "ok": true, "data": { } }
{ "ok": false, "error": { "message": "…", "code": "…" } }
```

Every route except `/api/health` requires a session. Authentication is the next
milestone, so protected routes currently answer `401 UNAUTHENTICATED`.

| Method | Route | Purpose | Status |
| --- | --- | --- | --- |
| GET | `/api/health` | Liveness plus which integrations are configured | Ready |
| GET | `/api/sources` | List the user's sources with chunk counts | Ready (needs auth) |
| POST | `/api/sources` | Create a source from a note or upload reference | Ready (needs auth) |
| GET | `/api/sources/:id` | One source with its chunks | Ready (needs auth) |
| DELETE | `/api/sources/:id` | Delete a source and its chunks | Ready (needs auth) |
| POST | `/api/sources/:id/process` | Chunk the extracted text and mark it ready | Ready (needs auth) |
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
| `UNAUTHENTICATED` | 401 | No session |
| `NOT_FOUND` | 404 | The row does not exist or belongs to another user |
| `NO_TEXT` | 409 | The source has no extracted text to process |
| `AI_NOT_CONFIGURED` | 503 | `AI_API_KEY` / `AI_CHAT_MODEL` are unset |
| `AI_REQUEST_FAILED` | 502 | The provider rejected the request or returned nothing usable |
| `EXTRACTION_UNAVAILABLE` | 501 | That source kind has no extractor yet |
| `NOT_IMPLEMENTED` | 501 | Feature is scaffolded but not built |
| `INTERNAL_ERROR` | 500 | Unexpected server error (logged) |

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
