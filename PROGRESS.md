# Project progress

## ContextDesk

The application provides workspace-scoped document retrieval, citations, task management, restricted summary previews and disposable fictional demos. The original Git history is retained.

## Database and security

The additive foundation and retrieval-permissions migrations were applied to the existing Supabase project. They add private demo and usage tables, idempotent provisioning and task completion. Vector retrieval is restricted to the service role and filtered by workspace. The exposed grader account was disabled for one year and its sessions revoked. Existing workspace data was preserved. The ban needs renewal or permanent retirement before it expires.

## Verification

A clean dependency install, ESLint, TypeScript, 11 unit tests, the offline evaluation, secret scan and production build passed. The dependency audit reported zero vulnerabilities after patching Next.js and its affected dependencies. The SQL isolation test passed inside a rolled-back transaction.

The preview browser passed five viewport checks, two-session isolation, citation interaction, task creation and completion, reset and a simulated summary. Six live smoke cases succeeded. The [evaluation report](docs/evaluation.md) distinguishes these checks from the 48-case dataset and records the limitations. The [demo guide](docs/demo.md) lists the screenshots.

## Deployment and remaining checks

The existing Vercel project and domain are retained. The production browser verified guest access, grounded answers, workspace switching, task creation, completion and deletion, a simulated summary, reset and exit. Three dataset questions and two action checks passed. No matching production warnings or errors appeared in the inspected 30-minute window. No demo sessions or demo accounts remained after cleanup.

A signed-in production HTTP smoke test passed with two disposable, pre-confirmed accounts. Password sign-in, protected access, provisioning, workspace management, upload, duplicate detection, cross-account denial and cleanup were verified. Supabase Site URL, redirect allowlist and email delivery still need verification in the dashboard. Confirmation and recovery email delivery require an authorised mailbox. The interactive signed-in UI has not been fully walked through. No external Discord messages were sent during testing. Git handoff is recorded separately when the changes can be pushed.

## Model decision

The current deployment and code default use `gemini-3.5-flash-lite`. Google deprecated the requested `gemini-3.5-flash` alias and routes it to 3.6 Flash. A 3.6 Flash request returned 503 during testing, while the Lite model passed the live smoke tests. The user approved retaining the configurable Lite default. The embedding model remains `gemini-embedding-001` at 768 dimensions.

## Session Log

| Date | Changes | Open items and next step |
| --- | --- | --- |
| 2027-01-01 | Restored the verified ContextDesk checkpoint in a separate checkout. Preserved the original working tree, restored project instructions and added current architecture and release guides. Local unit tests, offline evaluation and secret scan passed. | Publish the branch when GitHub write access is available and verify signed-in workflows with an authorised test account. The user approved the Lite default. Local dependency installation could not complete in offline mode. |
| 2027-01-01 | Verified signed-in production HTTP workflows with two disposable accounts. Both were removed and the test-account count returned to zero. Added an opt-in smoke script and report. | Verify email delivery and the interactive account UI. Publish the branch after GitHub write access is restored. |
