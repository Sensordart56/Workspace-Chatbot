# Deployment and operations

## Configuration

Use the existing Vercel project with its root directory set to `workspace-chatbot`. Set Node.js 22 or newer. Add the values from `workspace-chatbot/.env.example` in the relevant Vercel environment. Keep the service role key, Gemini key, webhook and cron secret server-only. Never paste actual secrets into Git, logs or screenshots.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon or publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only administrative access |
| `GEMINI_API_KEY` | Existing Gemini API key |
| `GEMINI_CHAT_MODEL` | Chat model ID, defaults to `gemini-3.5-flash-lite` |
| `CRON_SECRET` | Long random secret for the cleanup endpoint |
| `DISCORD_WEBHOOK_URL` | Optional server-only webhook |
| `DISCORD_OWNER_USER_ID` | Optional Supabase user ID permitted to send |

Google lists Gemini 3.5 Flash as deprecated and routes its alias to 3.6 Flash. The 3.6 Flash preview returned a provider 503 during verification, so the application defaults to stable `gemini-3.5-flash-lite`, which supports function calling and lists standard text usage on the free tier. See the [model notice](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash), [model capabilities](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) and [pricing](https://ai.google.dev/gemini-api/docs/pricing). Actual project access and billing remain account-specific. Confirm availability and billing before running live tests. The embedding model is `gemini-embedding-001` with 768 dimensions. Changing embedding models requires a planned reindex.

## Database

For a new Supabase project, enable pgvector and run `supabase/schema.sql` followed by the files in `supabase/migrations` in order. On an existing project, inspect migration history and apply only the missing migrations. Back up before any production schema change. The supplied migrations preserve existing workspaces and documents.

Check that row-level security is enabled on all workspace data and private tables. The service role must be the only client role allowed to execute the retrieval function and private RPCs.

## Authentication

In Supabase Authentication URL settings, set the site URL to the deployed origin. Add exact redirect URLs for `/auth/callback` on the deployed origin and on `http://localhost:3000` for local development. Enable the email provider and configure an email delivery service suitable for the intended audience. Review confirmation and recovery email templates to ensure links include the callback parameters expected by Supabase.

Test signup, email confirmation, sign-in, sign-out and password recovery with a dedicated test account. Check that a second account cannot access the first account's workspaces. Authentication settings and email delivery are managed in Supabase and must be verified on the target project.

## Limits and maintenance

Default daily limits are 100 demo sessions, 100 demo questions, 50 demo tasks and 500 total AI requests. A demo session permits 12 questions and 5 tasks. Signed-in accounts have a daily limit of 50 chat requests and 10 uploads. Each document is limited to 5 MB and 40 chunks. The database enforces counters across application instances.

Vercel invokes the authenticated cleanup endpoint once daily using `CRON_SECRET`. Cleanup is bounded and also runs when a new demo starts. Monitor expired sessions, provider quota errors and function timeouts. Demo templates are populated lazily using the existing embedding service. If the initial seed times out, subsequent attempts reuse completed templates.

## Rollout and recovery

Run the local checks and deploy a preview first. Verify the landing page, authentication, a demo session, citations, task creation, workspace isolation and reset. Confirm provider billing and rate limits before live AI tests. Promote only after those checks pass.

If a release fails, restore the previous Vercel deployment and leave additive database tables in place. Preserve user data. Disable external sending by removing the optional webhook settings. Rotate any exposed credentials and review historical access where appropriate.
