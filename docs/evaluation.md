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

No live evaluation results are claimed until the runner has completed on a configured deployment.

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
