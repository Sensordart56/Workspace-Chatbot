# ContextDesk

ContextDesk is a multi-workspace AI knowledge assistant. It retrieves passages from a selected workspace, answers with inspectable citations and supports explicit, auditable actions.

![ContextDesk dashboard with a cited fictional answer](docs/screenshots/dashboard-answer.webp)

**Explore the product** — [Live application](https://workspace-chatbot.vercel.app) · [Try Demo](https://workspace-chatbot.vercel.app/demo) · [Guided walkthrough](https://workspace-chatbot.vercel.app/walkthrough)

[Screenshot sequence](docs/demo.md) · [Architecture](docs/architecture.md) · [Authentication](docs/authentication.md) · [Deployment](docs/deployment.md) · [Evaluation](docs/evaluation.md)

## What it does

- Organises documents, conversations and tasks into independently owned workspaces.
- Accepts text, Markdown and text-based PDF files and indexes their content for vector retrieval.
- Returns answers with citations that open the supporting passage.
- Creates tasks on explicit request and lets users complete or delete them.
- Prepares a summary for review. External Discord delivery requires explicit confirmation and an authorised owner.
- Offers disposable, isolated demo sessions with two fictional organisations, usage limits and reset.

## How it works

```mermaid
flowchart TD
  U[Browser] --> A[Next.js API]
  A --> V[Verify workspace]
  V --> R[Scoped retrieval]
  R --> S[(Supabase pgvector)]
  R --> G[Gemini]
  G --> T[Validated actions]
  G --> U
```

The server checks ownership before reading workspace data. Vector search filters by workspace inside PostgreSQL. The model receives retrieved passages and returns numbered citations that open the supporting excerpt. Task actions require explicit user intent. External summaries require a separate confirmation and an authorised owner.

The stack uses Next.js, React, TypeScript, Tailwind CSS, Supabase Auth, PostgreSQL, pgvector, Gemini and Zod.

## Demo journey

Ask about leave in Acme, inspect the cited passage, switch to Nova and compare the answer. Create and complete a task, then ask an out-of-scope question. The [demo guide](docs/demo.md) provides the full 90-second sequence.

## Local development

Use Node.js 22 or newer and npm. Create a Supabase project with pgvector enabled and configure an existing Gemini API key. Check the provider's current quota and billing settings before using AI features.

```sh
cd workspace-chatbot
npm ci
cp .env.example .env.local
npm run dev
```

Fill in the local environment file before starting. Never commit it. Open http://localhost:3000. For a fresh database, run [schema.sql](workspace-chatbot/supabase/schema.sql) followed by the SQL files in [migrations](workspace-chatbot/supabase/migrations) in filename order. Existing installations should review and apply only migrations that have not already run. See the deployment guide for authentication settings and limits.

## Quality checks

```sh
cd workspace-chatbot
npm run lint
npm run typecheck
npm test
npm run build
npm run eval:offline
```

The [preview smoke report](workspace-chatbot/reports/live-smoke.json) records six browser cases. The [production report](workspace-chatbot/reports/production-verification.json) records three dataset questions and two action checks. The offline evaluation uses a deterministic lexical baseline over fictional documents. It does not establish the quality of the live vector search or model. The opt-in live evaluation makes real AI calls and requires an explicitly approved quota. Details and results are in [evaluation](docs/evaluation.md).

## Security and privacy

Server handlers verify the authenticated user and workspace ownership before service-role access. The database also enforces row-level security. Demo access uses a random, HTTP-only cookie and a disposable account, expires after an hour, and cannot upload or modify demo documents. AI requests and demo actions have database-backed daily limits. Secrets belong in server-side environment settings.

The repository includes an additive migration that restricts vector retrieval to the service role. Review [deployment](docs/deployment.md) before enabling external delivery. No public demo should use real client data.

## Repository layout

- `workspace-chatbot/app` — pages and API routes
- `workspace-chatbot/components` — responsive interface
- `workspace-chatbot/lib` — authentication, retrieval, ingestion and actions
- `workspace-chatbot/supabase` — database schema and migrations
- `workspace-chatbot/tests` — unit tests and evaluation fixtures
- `docs` — architecture, deployment, evaluation and portfolio notes

## Engineering choices and limitations

A single PostgreSQL database keeps workspace data and vectors together. Server-side ownership checks protect service-role operations. The approach keeps deployment simple while requiring careful review of every privileged query.

The demo uses disposable accounts and cached fictional embeddings. The first session may take longer while the cache is populated. Text-based PDFs are supported, while scanned PDFs need OCR before upload. Answers and citations need live evaluation with the configured model. Future improvements include hybrid retrieval, richer document metadata and a larger evaluation corpus.
