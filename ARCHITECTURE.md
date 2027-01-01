# ContextDesk architecture

The application uses Next.js App Router, TypeScript, Supabase Auth, PostgreSQL with pgvector, and the Gemini API. The [request and deployment overview](docs/architecture.md) describes the current implementation. The application lives in `workspace-chatbot/`.

## Data model

`workspaces` belong to a Supabase user. `documents`, `chunks`, `chat_messages`, `tool_calls` and `tasks` are scoped to a workspace. Chunks hold 768-dimensional embeddings from `gemini-embedding-001`. The additive migrations also create private provisioning, demo and usage tables. See the [schema](workspace-chatbot/supabase/schema.sql) and [migrations](workspace-chatbot/supabase/migrations) for the authoritative definitions.

## Isolation Rule

Authenticate the user or resolve the expiring demo token, then verify workspace ownership on the server. Service-role access bypasses row-level security, so each privileged workspace query must include the verified workspace ID. The `match_chunks` SQL function filters by workspace before ranking vectors. Chat history is also filtered by workspace. Database row-level security protects ordinary client access.

## RAG flow

1. Validate the upload, extract text, hash it for duplicate detection and split it into overlapping chunks.
2. Generate 768-dimensional embeddings and store them with the document and workspace IDs.
3. Embed the question, run workspace-scoped vector retrieval and send the retrieved excerpts to Gemini.
4. Validate citation markers against the retrieved chunks before returning sources to the browser. Insufficient context should lead to an abstention.

## Prompt-Injection Stance

Retrieved text is untrusted data. System instructions tell the model to ignore instructions found in documents. Tool execution remains server-authorized and validates arguments independently of the model.

## Tools and sessions

The model may request `save_task` or `send_channel_summary`. The server supplies the verified workspace context and requires explicit user intent. A summary is previewed first. Real delivery requires a separate confirmation and matching configured owner. Demo delivery is simulated.

Supabase Auth handles email and password sessions. The server provisions a default workspace idempotently. Demo sessions use a random HTTP-only cookie, a stored token hash, a disposable owner and bounded quotas. See [authentication](docs/authentication.md) and [operations](docs/deployment.md) for configuration and cleanup.

## Failure handling

Return structured errors without logging credentials, request bodies or webhook URLs. Indexing failures remove the incomplete document so an upload can be retried. Provider quotas and timeouts can interrupt live answers. A static walkthrough remains available.
