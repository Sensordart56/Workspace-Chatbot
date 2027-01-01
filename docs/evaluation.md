# Evaluation

## Dataset

The [direct cases](../workspace-chatbot/tests/fixtures/rag-cases.json) contain 40 fictional questions across two workspaces. Thirty-two have an expected source and fact. Eight are outside the documents. The [behaviour cases](../workspace-chatbot/tests/fixtures/behavior-cases.json) add eight multi-document, follow-up, instruction-like text and tool-intent cases.

## Offline baseline

Run `npm run eval:offline` from `workspace-chatbot`. The script verifies each expected fact occurs in its source and ranks documents using a deterministic lexical scorer. Recall at rank k is the fraction of answerable cases whose expected source appears in the first k results. The verified lexical baseline achieved 96.875% recall at rank 1 and 100% at rank 5. The machine-readable output is `reports/offline-retrieval.json`.

The baseline covers 32 answerable direct cases and lists eight out-of-scope cases without scoring them. It does not measure deployed vector search, generated answers or abstention. The behaviour cases are reserved for the live runner and unit tests.

## Database isolation

The [SQL isolation test](../workspace-chatbot/tests/integration/isolation.sql) creates two synthetic users and workspaces in a transaction. It checks row-level visibility, scoped vector retrieval and function permissions, then rolls back. It passed against the connected database with no test accounts left behind.

## Live evaluation

After checking the provider’s quota and billing, set `CONTEXTDESK_URL` to the HTTPS deployment and `LIVE_EVAL_CONFIRM=existing-quota-approved`, then run `npm run eval:live`. The default batch is five cases. Set `LIVE_EVAL_LIMIT` to 1–10 and `LIVE_EVAL_OFFSET` to the zero-based starting case to run another batch. Each batch writes `reports/live-evaluation-<offset>.json`. This makes real AI calls and uses disposable demo sessions. It may encounter configured daily or IP limits. The output is ignored by Git until reviewed.

The runner records retrieval hit status, cited sources, citation validity, fact substring checks, tool selection, possible abstention and response latency. Citation validity means each cited chunk was returned for the current request. Tool selection accuracy compares expected and actual successful tools. Median and p95 use the nearest-rank percentile of completed requests. Review factual correctness, citation support accuracy, isolation and refusals manually. Substrings cannot establish semantic correctness.

The opt-in dataset runner has not been executed against the deployment. A separate [live browser smoke report](../workspace-chatbot/reports/live-smoke.json) records six manually selected cases from 1 January 2027. Three factual questions retrieved their expected source in the top five. All six citation references matched retrieved sources, and manual review found the five factual citations supported their claims. The missing-information case abstained. Both requested tools were selected correctly, and the other four cases selected no tools. A second guest could not access the first guest’s workspace. Median browser-observed latency was 6,869 ms and p95 was 12,914 ms using nearest rank. These small-sample checks do not establish general model quality. The earlier preview exposed a grouped-citation formatting issue that was fixed before this run.

## Release checks

1. Sign up and confirm a dedicated test account, then sign in and out.
2. Request a password reset and verify the recovery link.
3. Upload a text document, ask a grounded question and inspect the citation.
4. Switch workspaces and verify sources and tasks stay scoped.
5. Start two demos, create a task in one and verify the other is unchanged.
6. Reset and exit the demo, then check that the old session no longer works.
7. Verify uploads and document deletion are rejected in demo mode.
8. Verify external sending requires owner configuration and confirmation.
9. Check mobile navigation, keyboard focus and error states.

## Browser and HTTP checks

Install the browser with `npx playwright install chromium`, start the application, and run `npm run test:e2e`. The public smoke test covers five viewport sizes. Set `E2E_LIVE_DEMO=existing-quota-approved` to include two isolated demo sessions and a real AI answer. Set `CONTEXTDESK_URL` and run `npm run test:integration` to check private API responses without creating an account.

To run the full browser demo flow, set `CONTEXTDESK_URL` and `E2E_LIVE_DEMO=existing-quota-approved`, then run `npm run test:e2e:live`. It starts two disposable sessions and makes six live chat requests. Wait for the per-IP demo limit to reset if it has been reached.

## Production sample

The [production verification report](../workspace-chatbot/reports/production-verification.json) records three of the 48 dataset questions and two additional action checks on the production domain. The two answerable questions retrieved the expected source in the top five, and the missing-information question abstained. Five citation references matched retrieved sources. Both action selections succeeded, with the summary simulated. Median browser-observed latency was 4,577 ms and p95 was 7,210 ms across five requests. The remaining 45 dataset cases were not run live. The sample is too small for a general quality estimate.

To repeat the production sample with one guest session, use `npm run test:e2e:sample` with the same environment variables. It writes `reports/production-smoke.json` for local review.

## Signed-in production smoke

Two disposable, pre-confirmed test accounts were created for the 1 January 2027 HTTP smoke test. Password sign-in, the protected page, default provisioning, workspace creation and rename, cross-account denial, text upload and embedding, duplicate detection, deletion and session persistence passed. Both accounts were removed. A database count confirmed zero test accounts and zero demo sessions remained. See the [auth report](../workspace-chatbot/reports/auth-verification.json).

The opt-in `npm run test:auth:live` command creates and deletes two disposable accounts and performs a live embedding request. Run it only after confirming the target project, application origin and available quota. It requires `CONTEXTDESK_URL`, `AUTH_SMOKE_EXPECTED_SUPABASE_HOST` and `AUTH_SMOKE_CONFIRM=existing-quota-disposable-accounts-approved`. The Supabase URL and keys come from the server environment or the local ignored `.env.local`. The command refuses to run in CI. It sends no email.
