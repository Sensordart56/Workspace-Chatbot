# ContextDesk plan

## Milestones

| Milestone | Status |
| --- | --- |
| Workspace ownership, authentication and ingestion | Implemented |
| Scoped retrieval, citations and tools | Implemented and tested |
| Disposable fictional demos and usage limits | Implemented and tested |
| Responsive interface, screenshots and walkthrough | Verified in browser |
| CI, offline evaluation and deployment | Configured and verified |
| Signed-in account API workflows | Verified with disposable accounts |
| Email confirmation and recovery delivery | Requires an authorised mailbox |
| GitHub publication | Pending write access or a successful normal Git push |

## Folder structure

- `workspace-chatbot/app` contains pages and API routes.
- `workspace-chatbot/components` contains the interface.
- `workspace-chatbot/lib` contains authentication, ingestion, retrieval and tools.
- `workspace-chatbot/supabase` contains the schema and additive migrations.
- `workspace-chatbot/tests` contains unit, integration and browser checks.
- `docs` contains deployment, evaluation and demo guides.

## API contract

Workspace routes verify the user and ownership before accessing workspace data. The route implementations define the full request and response schemas.

| Routes | Purpose |
| --- | --- |
| `GET, POST /api/workspaces`, `PATCH, DELETE /api/workspaces/[id]` | Manage workspaces |
| `POST /api/upload`, `GET /api/documents`, `DELETE /api/documents/[id]` | Manage documents |
| `GET /api/documents/[id]/source` | Inspect a source |
| `POST /api/chat`, `GET /api/chat/history` | Grounded conversation |
| `GET /api/tasks`, `PATCH, DELETE /api/tasks/[id]` | Manage tasks |
| `GET /api/tool-calls`, `POST /api/summaries/send` | Review actions and confirm summary delivery |
| `POST /api/demo/start`, `POST /api/demo/reset`, `POST /api/demo/exit` | Manage isolated demos |

## Release checklist

- Install with the lockfile and run lint, type checking, unit tests, the offline evaluation and a production build.
- Review incremental SQL migrations and verify workspace isolation in a rolled-back test.
- Verify a preview and the production domain with fictional demo data.
- Verify Supabase URL settings, email confirmation and password recovery with a dedicated account.
- Review provider quotas and inspect runtime errors after deployment.

## Deployment

Follow the [deployment guide](docs/deployment.md) for environment variables, migration order, authentication settings and rollback. The [evaluation guide](docs/evaluation.md) records measured results and remaining checks.
