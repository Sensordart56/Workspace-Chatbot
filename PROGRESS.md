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

Supabase Site URL, redirect allowlist and email delivery still need verification in the dashboard. Email confirmation and password recovery delivery require a dedicated authorised email account. Signed-in upload, duplicate upload and workspace CRUD need an account-level walkthrough. No external Discord messages were sent during testing. Git handoff is recorded separately when the changes can be pushed.
