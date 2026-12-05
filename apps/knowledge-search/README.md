# Introduction

Knowledge Search is a web app for keeping a personal library of documents and finding things in it. You upload your PDFs, then browse them, search them by meaning, and ask questions in plain language. Answers come with citations that point back to the source document and page.

The MVP covers uploading and managing PDFs, search by meaning, and answers with citations. More file types, accounts, and other later work are listed under [Out of Scope](.docs/PROJECT.md#22-out-of-scope).

# Docs

The project's docs live in `apps/knowledge-search/.docs/`. They describe what the app does and how it fits together; they are not a reference for the code.

1. `README.md` (this file): what the project is, where things live, how to run it.
2. [PROJECT.md](.docs/PROJECT.md): the PRD for the MVP. Why the project exists, scenarios, goals, scope (one user, PDF only, 20 MB per file), constraints, assumptions, functional and non-functional requirements, tech stack, system overview and main flows, open decisions, risks, and glossary.

A phase plan is not written yet.

Related docs outside this folder:

- `apps/knowledge-search/server/.docs/architecture.md`: backend layout, how to run the server, environment variables, migrations, and the endpoints that exist.
- `docs/file-upload.md`: the implementation checklist for document upload (FR-1).
- `docs/features.md` and `docs/scope.md`: the earlier feature list and scope, kept for reference. Where they differ from PROJECT.md, PROJECT.md wins.
- `docs/README.md`: index of all project docs in the repo.

# Where things live

The repo is a pnpm workspace run with Turborepo. Workspace folders are `apps/*`, `apps/*/*`, and `packages/*`. Each app (`apps/knowledge-search`) holds its own parts, such as `web` and `server`.

| Path                                        | What it is                                                                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/knowledge-search/`                    | One folder per app, one subfolder per part: `web/` (frontend) and `server/` (backend). Add `mobile/` or `desktop/` only when they exist.                           |
| `apps/knowledge-search/web/`                | Frontend: React 19, TypeScript, Vite, Tailwind. Package name `knowledge-search-web`.                                                                               |
| `apps/knowledge-search/web/src/main.tsx`    | Frontend entry: loads global styles, wraps the app in `ThemeProvider`, renders `App`.                                                                              |
| `apps/knowledge-search/web/src/App.tsx`     | Root component (placeholder for now).                                                                                                                              |
| `apps/knowledge-search/web/src/components/` | Components used only by this app. `@/` points to `src/`.                                                                                                           |
| `packages/ui/`                              | Shared UI library `@workspace/ui`: shadcn components (Base UI), `cn` helper, global styles.                                                                        |
| `packages/ui/src/components/`               | Shared components, imported as `@workspace/ui/components/<name>`.                                                                                                  |
| `packages/ui/src/styles/globals.css`        | Tailwind setup and theme variables, imported as `@workspace/ui/globals.css`.                                                                                       |
| `apps/knowledge-search/server/`             | Backend: FastAPI on Python 3.13, managed with uv. Package name `knowledge-search-server`.                                                                          |
| `apps/knowledge-search/server/src/app.py`   | The FastAPI app and its routes.                                                                                                                                    |
| `apps/knowledge-search/server/src/main.py`  | Server entry; register routers here.                                                                                                                               |
| `apps/knowledge-search/server/alembic/`     | Alembic migrations for the `knowledge_search` Postgres schema. Tables are models in `server/src/models.py`. See [Database](server/.docs/architecture.md#database). |
| `apps/knowledge-search/.docs/`              | Project docs (see [Docs](#docs)).                                                                                                                                  |

The `templates/` folder holds starters for new apps and is not used by Knowledge Search.

`@workspace/auth`, once planned for login, does not exist in the repo right now; `packages/auth` was removed. Authentication for multiple users is an open decision (Q5 in [Project](.docs/PROJECT.md#5-open-decisions)), needed before accounts, which come in a later release.

# Running and checking

Use pnpm 10 and Node 20 or newer for the workspace, and uv for the Python server. Run commands from the repo root.

```bash
pnpm install

pnpm --filter knowledge-search-web dev       # frontend, Vite (port 5173 by default)
pnpm --filter knowledge-search-server dev    # backend, port 8000 (set PORT to change)

pnpm --filter knowledge-search-web typecheck
pnpm --filter knowledge-search-web lint      # oxlint
pnpm --filter knowledge-search-web build
```

`pnpm dev` at the root starts every app and server in the workspace, not only this project.

The backend has no lint, typecheck, or test setup yet. Ruff, mypy, and pytest are planned (Checks in the [Tech Stack](.docs/PROJECT.md#41-tech-stack)), and NFR-13 requires them to pass before every merge.

To add a shadcn component to the shared library:

```bash
pnpm dlx shadcn@latest add <component> -c apps/knowledge-search/web
```

The component is written to `packages/ui/src/components/`.

# Working on the project

1. Build what [Project](.docs/PROJECT.md) defines for the MVP. No phase order exists yet; ask the user which requirement to work on before starting a new one. Document upload already has a checklist in `docs/file-upload.md`.
2. Anything marked "Not decided yet", "not set yet", or "to be set" in the docs is open, and has a row with an ID (Q1, Q2, …) in [Open Decisions](.docs/PROJECT.md#5-open-decisions). Ask the user instead of picking an answer, then write the decision into the section it belongs to and remove the row.
3. When scope, a requirement, or a risk changes, update [Project](.docs/PROJECT.md) in the same change, in every place the item appears (requirements, goal coverage, flows, open decisions, risks).
4. Put shared UI in `packages/ui`; put components only this app uses in `apps/knowledge-search/web/src/components/`.
5. Put backend routes in `apps/knowledge-search/server/src/` and register them in `main.py`. Add each endpoint to `apps/knowledge-search/server/.docs/architecture.md` when it ships.
6. Put tables in `apps/knowledge-search/server/src/models.py` and migrations in `server/alembic/versions/`; apply them with `uv run alembic upgrade head` from the server folder. Storage code (R2) lives in the server too, under `src/`.
7. When code changes where things live, how to run them, or the stack, update this file in the same change.
