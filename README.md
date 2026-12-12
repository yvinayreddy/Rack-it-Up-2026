# Rack-It-Up 2026

<div align="center">

**An AI-powered study workspace for understanding, revising, and mastering complex subjects.**

![Status](https://img.shields.io/badge/status-MVP%20development-blue)
![License](https://img.shields.io/badge/license-Apache_2.0-green)

[Overview](#overview) • [Problem](#the-problem) • [Features](#current-features) • [How It Works](#how-it-works) • [Roadmap](#roadmap) • [Contributing](#contributing)

</div>

---

## Overview

**Rack-It-Up 2026** is a learning platform that turns study material from different sources into a personalized learning experience. It helps students ask questions, practice concepts, track progress, and stay consistent while keeping explanations grounded in their own material.

The project brings AI tutoring, content analysis, exam preparation, revision tools, and learning analytics into one unified workspace.

> **Project status:** The application has a working Next.js UI, authenticated API routes, PostgreSQL/Prisma persistence, local and S3-ready storage, source processing, embeddings, chat, quizzes, flashcards, plans, and insights. Topic extraction, deadline planning, topic-scoped chat, semantic vector retrieval, PDF/OCR, and the progress dashboard remain in progress.

## The Problem

Most students switch between videos, PDFs, notes, websites, flash cards, and practice tests. Important concepts become fragmented across tools, and generic AI answers are not always aligned with a course syllabus or source material.

Rack-It-Up 2026 aims to solve this by providing:

- A centralized place for study resources
- Answers that reference uploaded or selected source material
- Adaptive practice based on strengths and weaknesses
- Short, structured explanations instead of overwhelming responses
- Clear progress tracking and a consistent study routine

## Current Features

### AI Learning Assistant

- Context-aware chat for questions about uploaded study material
- Plain-language and detailed explanations
- Step-by-step answers with working and reasoning
- Follow-up questions for uncertain or incomplete understanding
- Concept comparisons, examples, analogies, and memory aids
- Citations or source references for answers where supported

### Study Material Analysis

- PDF, document, and slide summarization
- YouTube and lecture video transcript analysis
- Web article and reference extraction
- Audio and recorded lecture transcription
- Chapter, topic, and keyword extraction
- Automatic concept maps and study outlines

### Exam and Revision Tools

- AI-generated quizzes with multiple difficulty levels
- Practice tests based on a selected syllabus or topic
- Short-answer, long-answer, and coding question generation
- Flash cards generated from source material
- Daily revision reminders and spaced-repetition review
- Weak-area detection and personalized practice recommendations
- Mock exam mode with time limits and answer evaluation

### Study Planning

- Personalized study plans based on goals and available time
- Syllabus and topic progress tracking
- Daily learning schedules and milestones
- Study streaks, goals, and completion history
- Estimated preparation readiness

### Learning Insights

- Topic-level mastery scores
- Quiz and test performance trends
- Revision history
- Time spent by subject or topic
- Strength and weakness summaries
- Actionable recommendations for the next study session

### Additional Experience

- Light and dark themes
- Mobile-responsive study workspace
- Saved chats and generated materials
- Source, file, and session organization
- Shareable study guides
- Search across notes and AI conversations

## How It Works

```text
Study source
    |
    +-- PDF / Document
    +-- Web resource
    +-- Typed notes
                |
                v
       Text extraction and processing
                |
                v
          Source chunking
                |
                v
     Retrieval and AI generation
                |
                v
   Tutor, quiz, summary, or study plan
```

1. **Add material** by uploading a document or connecting a supported source.
2. **Extract knowledge** into readable text and searchable sections.
3. **Index concepts** so the assistant can retrieve the most relevant context.
4. **Choose an action** such as chat, summarize, create flash cards, or start a quiz.
5. **Practice and improve** with feedback, revision prompts, and progress tracking.
6. **Adjust the plan** based on performance and learning goals.

## Example Workflows

### Learn a new topic

Upload a lecture PDF, generate a concept summary, ask the AI tutor for examples, and finish with a short quiz.

### Prepare for an exam

Select an exam syllabus, upload previous study materials, create a revision schedule, take a mock test, and review weak areas.

### Review a lecture

Paste a YouTube link or upload an audio recording, generate a concise outline, create flash cards, and export key points.

## Architecture

```text
                         +-------------------+
                         |       Web UI      |
                         +---------+---------+
                                   |
                                   v
                         +-------------------+
                         |  API / Backend    |
                         +---------+---------+
                                   |
              +--------------------+--------------------+
              |                    |                    |
              v                    v                    v
      +---------------+    +----------------+    +----------------+
      |  AI Services  |    | Vector Search  |    |   Data Store   |
      +---------------+    +----------------+    +----------------+
              |
              v
      +----------------+
      | Source Inputs  |
      | PDF, video,    |
      | audio, web     |
      +----------------+
```

The implementation is modular so providers, storage services, and source processors can be replaced or extended. See [Architecture](docs/architecture.md) for the target topic and planning model.

## Technology Stack

| Area | Choice |
| --- | --- |
| Frontend | Next.js 16 App Router, React 19, Tailwind CSS 4 |
| Backend | Next.js route handlers |
| Database | PostgreSQL 17 via Prisma |
| Vector search | pgvector |
| AI generation | Any OpenAI-compatible endpoint |
| Authentication | HTTP-only session cookie with email/password |
| File storage | Local development uploads, S3-compatible production storage |
| Document processing | Plain text/notes extraction; PDF and OCR planned |
| Testing | Vitest for pure logic |
| Deployment | Docker and Docker Compose |

## Repository Structure

The implementation is a single Next.js application with a modular `src/lib`, so
providers and pipelines can be replaced without touching the UI:

```text
.
├── src/
│   ├── app/
│   │   ├── (app)/            # Workspace: dashboard, sources, chat, quiz, flashcards, plan, insights
│   │   ├── (auth)/           # Login and registration
│   │   ├── api/              # Route handlers (health, sources, chat, quiz, flashcards, plan, insights)
│   │   ├── layout.tsx
│   │   ├── page.tsx          # Landing page
│   │   └── globals.css       # Tailwind 4 theme tokens
│   ├── components/
│   │   ├── layout/           # Sidebar and topbar shell
│   │   └── ui/               # Button, card, input, empty state, badge
│   └── lib/
│       ├── ai/               # Provider client, prompts, retrieval (RAG)
│       ├── api/              # Response envelope and error mapping
│       ├── auth/             # Session lookup and guards
│       ├── db/               # Prisma client singleton
│       ├── extraction/       # Source text extraction
│       ├── storage/          # Local uploads, S3-ready
│       ├── study/            # Quiz, flashcards, plan, scoring
│       ├── shared/           # Types and utilities
│       └── env.ts            # Validated environment contract
├── prisma/schema.prisma      # Data model (users, sources, chunks, chats, quizzes, plans)
├── db/init/                  # pgvector and citext extensions for Docker
├── docs/                     # Architecture and API documentation
├── tests/                    # Test notes; unit tests sit next to their modules
├── Dockerfile
├── docker-compose.yml
└── README.md
```


## Getting Started

**Prerequisites:** Node.js 22+ and Docker (for PostgreSQL with pgvector).

```bash
git clone https://github.com/yvinayreddy/Rack-it-Up-2026.git
cd Rack-it-Up-2026
```

**1. Install dependencies**

```bash
npm install
```

**2. Configure the environment**

```bash
copy .env.example .env
```

The defaults point at the Docker database and leave the AI provider blank, so the
app runs without any paid service. Set `AI_API_KEY` and `AI_CHAT_MODEL` (any
OpenAI-compatible endpoint) to enable the tutor, quizzes, cards, and plans.

**3. Start PostgreSQL and sync the schema**

```bash
docker compose up -d
npm run db:push
```

**4. Run the app**

```bash
npm run dev
```

Open http://localhost:3000. `GET /api/health` reports which integrations are configured.

**Other commands**

| Command | Purpose |
| --- | --- |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Unit tests (see `tests/README.md`) |
| `npm run db:migrate` | Create a reviewable migration |
| `npm run db:studio` | Browse the database |


## Roadmap

- [x] Scaffold the Next.js web application
- [x] Add authentication and source isolation
- [x] Add source upload and text ingestion
- [x] Add chunking and optional embeddings
- [x] Build the source-grounded AI tutor
- [x] Add generated quizzes and graded attempts
- [x] Add flashcard generation and spaced repetition
- [x] Add generated study plans and learning insights
- [ ] Implement PDF text extraction and OCR
- [ ] Replace source-order retrieval with pgvector similarity search
- [ ] Extract, order, edit and link topics from all sources
- [ ] Implement deadline, macro, micro and re-planning flows
- [ ] Build topic pages with material, exam questions and mistakes
- [ ] Add ahead/behind progress and weekly dashboards
- [ ] Add YouTube, audio and web source support
- [ ] Improve accessibility and mobile experiences
- [ ] Add broader integration and end-to-end test coverage

## MVP Scope

The first release should focus on completing one strong learning loop:

1. Upload or paste study material.
2. Generate a clear summary and topic breakdown.
3. Chat with an AI tutor grounded in that material.
4. Create a practice quiz.
5. Review performance and repeat weak topics.

Advanced integrations should follow only after the core experience is reliable and measurable.

## Privacy and Responsible AI

Study material may contain personal, academic, or proprietary information. A production implementation should include:

- Clear consent and transparent data handling
- Encryption in transit and at rest
- Configurable document retention and deletion
- Explicit controls for AI-provider data usage
- Prompt-injection defenses for uploaded content
- Source attribution wherever available
- Confidence indicators and user verification for important answers
- Moderation and safe handling of harmful or unsafe queries

AI-generated content should support learning; it must not replace educator guidance or be presented as guaranteed factual truth.

## Contributing

Contributions are welcome once the implementation and contribution workflow are established.

For now, useful contributions include:

- Reviewing the proposed MVP
- Sharing study and exam workflows
- Designing wireframes
- Recommending accessible and privacy-friendly architecture
- Drafting product requirements and edge cases
- Adding issue templates and project documentation

Before substantial implementation changes, open an issue to discuss the idea and confirm the approach.

## License

This project is licensed under the [Apache License 2.0](LICENSE).

---

<div align="center">

Built to help students spend less time searching and more time understanding.

</div>