# Tests

Unit tests live next to the module they cover (`src/**/*.test.ts`). End-to-end
tests belong in `tests/e2e` once Playwright is added.

```bash
npm test          # single run
npm run test:watch
```

## Current scope

Pure logic is covered: quiz grading, spaced-repetition scheduling, mastery
scoring, text chunking, cosine similarity, and context building. Everything
that needs a database or an AI provider is still manual.

## Known issue

Vitest currently fails to start in this workspace with
`Vitest failed to find the current suite`, for every test file, including a
trivial one. The install is clean (single `vitest`/`vite`), so the likely cause
is the space in the absolute path (`V:\Devlopment\Rack It Up 2026`), which is a
known Vitest/Vite-on-Windows problem. Two ways forward:

1. Rename the folder so it has no spaces (for example `Rack-It-Up-2026`).
2. Replace Vitest with another runner (Jest, or `node --test` with `tsx`).
