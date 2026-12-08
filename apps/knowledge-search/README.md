# Introduction

Knowledge Search is a web app for keeping a personal library of documents and finding things in it. You upload your PDFs, then browse them, search them by meaning, and ask questions in plain language. Answers come with citations that point back to the source document and page.

The MVP covers uploading and managing PDFs, search by meaning, and answers with citations. More file types, accounts, and other later work are listed under [Out of Scope](PRD.md#22-out-of-scope).

# Docs

The project's docs sit at the root of `apps/knowledge-search/`, next to the `web/` and `server/` folders. They describe what the app does and how it fits together; they are not a reference for the code. The rules for keeping them current are in `AGENTS.md` at the repo root.

1. `README.md` (this file): what the project is, where things live, how to run it.
2. [PRD.md](PRD.md): the agreed plan, versioned. Why the project exists, scenarios, goals, scope (one user, PDF only, 20 MB per file), constraints, assumptions, functional and non-functional requirements, glossary, and the revision history.
3. [ARCHITECTURE.md](ARCHITECTURE.md): how it is built. Tech stack, system overview, main flows, data model, API, deployment, observability, and decisions taken.
4. [PROJECT.md](PROJECT.md): where it stands. Plans index, status of each requirement, open decisions, and risks.
5. `plans/`: one implementation plan per increment, numbered. None written yet.

Related docs outside this folder:

- [server/README.md](server/README.md): server layout, running, environment variables, and migrations.
- `docs/file-upload.md`: the implementation checklist for document upload (FR-1).
- `docs/features.md` and `docs/scope.md`: the earlier feature list and scope, kept for reference. Where they differ from PRD.md, PRD.md wins.
- `docs/README.md`: index of all project docs in the repo.

# Where things live

The repo is a pnpm workspace run with Turborepo. Workspace folders are `apps/*`, `apps/*/*`, and `packages/*`. Each app (`apps/knowledge-search`) holds its own parts, such as `web` and `server`.

| Path                                        | What it is                                                                                                                                                                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/knowledge-search/`                    | One folder per app, one subfolder per part: `web/` (frontend) and `server/` (backend). Add `mobile/` or `desktop/` only when they exist. The project docs sit at its root (see [Docs](#docs)). |
| `apps/knowledge-search/web/`                | Frontend: React 19, TypeScript, Vite, Tailwind. Package name `knowledge-search-web`.                                                                                                           |
| `apps/knowledge-search/web/src/main.tsx`    | Frontend entry: loads global styles, wraps the app in `ThemeProvider`, renders `App`.                                                                                                          |
| `apps/knowledge-search/web/src/App.tsx`     | Root component (placeholder for now).                                                                                                                                                          |
| `apps/knowledge-search/web/src/components/` | Components used only by this app. `@/` points to `src/`.                                                                                                                                       |
| `packages/ui/`                              | Shared UI library `@workspace/ui`: shadcn components (Base UI), `cn` helper, global styles.                                                                                                    |
| `packages/ui/src/components/`               | Shared components, imported as `@workspace/ui/components/<name>`.                                                                                                                              |
| `packages/ui/src/styles/globals.css`        | Tailwind setup and theme variables, imported as `@workspace/ui/globals.css`.                                                                                                                   |
| `apps/knowledge-search/server/`             | Backend: FastAPI on Python 3.13, managed with uv. Package name `knowledge-search-server`.                                                                                                      |
| `apps/knowledge-search/server/src/app.py`   | The FastAPI app and its routes.                                                                                                                                                                |
| `apps/knowledge-search/server/src/main.py`  | Server entry; register routers here.                                                                                                                                                           |
| `apps/knowledge-search/server/alembic/`     | Alembic migrations for the `knowledge_search` Postgres schema. Tables are models in `server/src/models.py`. See [Migrations](server/README.md#migrations).                                     |

The `templates/` folder holds starters for new apps and is not used by Knowledge Search.

`@workspace/auth`, once planned for login, does not exist in the repo right now; `packages/auth` was removed. Authentication for multiple users is an open decision (Q5 in [Open Decisions](PROJECT.md#2-open-decisions)), needed before accounts, which come in a later release.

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

The backend has no lint, typecheck, or test setup yet. Ruff, mypy, and pytest are planned (Checks in the [Tech Stack](ARCHITECTURE.md#1-tech-stack)), and NFR-13 requires them to pass before every merge.

To add a shadcn component to the shared library:

```bash
pnpm dlx shadcn@latest add <component> -c apps/knowledge-search/web
```

The component is written to `packages/ui/src/components/`.

# Working on the project

1. Work from the active plan in `plans/`, in its phase order. No plan exists yet: ask the user what to plan first, and write it from `templates/docs/plan.md` before starting the work.
2. Anything marked "Not decided yet", "not set yet", or "to be set" in the docs is open, and has a row with an ID (Q1, Q2, …) in [Open Decisions](PROJECT.md#2-open-decisions). Ask the user instead of picking an answer.
3. Put shared UI in `packages/ui`; put components only this app uses in `apps/knowledge-search/web/src/components/`.
4. Put backend routes in `apps/knowledge-search/server/src/` and register them in `main.py`. Add each endpoint to [API](ARCHITECTURE.md#5-api) when it ships.
5. Put tables in `apps/knowledge-search/server/src/models.py` and migrations in `server/alembic/versions/`; apply them with `uv run alembic upgrade head` from the server folder. Add each table to [Data Model](ARCHITECTURE.md#4-data-model) when it ships. Storage code (R2) lives in the server too, under `src/`.
6. When code changes where things live, how to run them, or the stack, update this file in the same change.
