# Architecture

## Request flow

```mermaid
flowchart TD
  U[Browser] --> A[Next.js API]
  A --> V[Verify session and workspace]
  V --> R[Scoped retrieval]
  R --> S[(Supabase pgvector)]
  V --> G[Gemini generation]
  R --> G
  G --> T[Validated tool requests]
  T --> S
  G --> U
```

The server verifies a Supabase user with `getUser` or resolves a hashed, expiring demo token. Every workspace operation checks ownership before accessing rows with the service role. Database row-level security provides an additional boundary for ordinary Supabase clients.

## Document ingestion

The upload route validates size, extension and PDF signature. Text is extracted and split into overlapping chunks. A content hash detects duplicates within the workspace. Each chunk receives a normalized 768-dimensional embedding. If indexing fails, the newly created document is removed so a later upload can retry.

## Retrieval and answers

The `match_chunks` database function filters by workspace before ordering by cosine distance. The server supplies retrieved text as untrusted context, requests numbered citations and maps valid markers to document excerpts. Empty or insufficient context should produce an abstention. Model behaviour still requires live evaluation.

## Actions

The server validates tool arguments and requires an explicit request in the user's message before saving a task or preparing a summary. A summary requires a separate confirmation request for delivery. Real Discord sending is available only when a webhook and matching owner ID are configured. Demo sends are simulated.

## Demo lifecycle

A guest receives a random HTTP-only token. Only its hash is stored. A disposable Supabase user owns two fictional workspaces. A shared, private template cache avoids embedding the same documents for every guest. Session and daily counters are updated transactionally. Exit removes the disposable account and its data. A daily authenticated cron removes expired sessions in bounded batches.

## Boundaries

The service role bypasses row-level security, so ownership checks and workspace filters are mandatory in server routes. Demo templates, counters and sessions have no client access. AI quotas are application limits, not a provider billing guarantee. Configure the provider's own budget controls where available.
