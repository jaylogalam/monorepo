# Introduction

Knowledge Search is a web app for keeping a personal library of documents and finding things in it. You upload your PDFs, then browse them, search them by meaning, and ask questions in plain language. Answers come with citations that point back to the source document and page.

The app grows in steps: it starts with uploading and managing PDFs, then adds search, question answering, more file types, and accounts. See [Features](features.md) for the full list and [Scope](scope.md) for current limits.

This file is the entry point for developers and AI agents. Read it first, then open only the docs and code you need.

# Docs

All docs for this project live in `apps/knowledge-search/.docs/`. They describe what the app does and how it fits together; they are not a reference for the code.

1. `overview.md` (this file): what the project is, where things live, how to run it.
2. [scope.md](scope.md): who it is for and current limits (one user, PDF only, 20 MB per file).
3. [features.md](features.md): every feature in build order, each with status, dependencies, details, and a flow diagram.
4. [architecture.md](architecture.md): the main parts of the system, the tech stack, and deployment (not written yet).

Related docs outside this folder:

- `apps/knowledge-search/server/.docs/architecture.md`: backend stack versions, how to run the server, and the planned API endpoints.
- `docs/README.md`: index of all project docs in the repo.

# Where things live

The repo is a pnpm workspace run with Turborepo. Workspace folders are `apps/*`, `apps/*/*`, and `packages/*`. Each app (`apps/knowledge-search`) holds its own parts, such as `web` and `server`.

| Path                                        | What it is                                                                                                                                                            |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/knowledge-search/`                    | One folder per app, one subfolder per part: `web/` (frontend) and `server/` (backend). Add `mobile/` or `desktop/` only when they exist.                              |
| `apps/knowledge-search/web/`                | Frontend: React 19, TypeScript, Vite, Tailwind. Package name `knowledge-search-web`.                                                                                  |
| `apps/knowledge-search/web/src/main.tsx`    | Frontend entry: loads global styles, wraps the app in `ThemeProvider`, renders `App`.                                                                                 |
| `apps/knowledge-search/web/src/App.tsx`     | Root component (placeholder for now).                                                                                                                                 |
| `apps/knowledge-search/web/src/components/` | Components used only by this app. `@/` points to `src/`.                                                                                                              |
| `packages/ui/`                              | Shared UI library `@workspace/ui`: shadcn components (Base UI), `cn` helper, global styles.                                                                           |
| `packages/ui/src/components/`               | Shared components, imported as `@workspace/ui/components/<name>`.                                                                                                     |
| `packages/ui/src/styles/globals.css`        | Tailwind setup and theme variables, imported as `@workspace/ui/globals.css`.                                                                                          |
| `apps/knowledge-search/server/`             | Backend: FastAPI on Python 3.13, managed with uv. Package name `knowledge-search-server`.                                                                             |
| `apps/knowledge-search/server/src/app.py`   | The FastAPI app and its routes.                                                                                                                                       |
| `apps/knowledge-search/server/src/main.py`  | Server entry; register routers here.                                                                                                                                  |
| `apps/knowledge-search/server/alembic/`     | Alembic migrations for the `knowledge_search` Postgres schema. Tables are models in `server/src/models.py`. See [Database](../server/.docs/architecture.md#database). |
| `apps/knowledge-search/.docs/`              | Project docs (see [Docs](#docs)).                                                                                                                                     |

Other folders (`apps/web`, `apps/inventory-management`, `templates/`) belong to other projects and are not used by Knowledge Search.

`@workspace/auth`, which [Architecture](architecture.md) and [Authentication](features.md#7-authentication-and-per-user-libraries) name for login, does not exist in the repo right now; `packages/auth` was removed. It has to be added back or replaced before feature 7.

# Running and checking

Use pnpm 10 and Node 20 or newer for the workspace, and uv for the Python server. Run commands from the repo root.

```bash
pnpm install

pnpm --filter knowledge-search-web dev   # frontend, Vite (port 5173 by default)
pnpm --filter knowledge-search-server dev   # backend, port 8000 (set PORT to change)

pnpm --filter knowledge-search-web typecheck
pnpm --filter knowledge-search-web lint       # oxlint
pnpm --filter knowledge-search-web build
```

`pnpm dev` at the root starts every app and server in the workspace, not only this project.

The backend has no lint, typecheck, or test setup yet. Ruff, mypy, and pytest are planned (see `apps/knowledge-search/server/.docs/architecture.md`).

To add a shadcn component to the shared library:

```bash
pnpm dlx shadcn@latest add <component> -c apps/knowledge-search/web
```

The component is written to `packages/ui/src/components/`.

# Working on the project

1. Build features in the order of [Features](features.md). Each feature lists its dependencies; do not start one before they are done.
2. When a feature's state changes, update its `STATUS` (`Not Started`, `In Progress`, `Done`) in [Features](features.md).
3. Anything marked "not decided yet" or "not chosen yet" in the docs is an open question. Ask the user instead of picking an answer, then write the decision into the docs.
4. Put shared UI in `packages/ui`; put components only this app uses in `apps/knowledge-search/web/src/components/`.
5. Put backend routes in `apps/knowledge-search/server/src/` and register them in `main.py`. Follow the planned endpoint list in `apps/knowledge-search/server/.docs/architecture.md`.
6. Put tables in `apps/knowledge-search/server/src/models.py` and migrations in `server/alembic/versions/`; apply them with `uv run alembic upgrade head` from the server folder. Storage code (R2) lives in the server too, under `src/`.
7. When code changes where things live, how to run them, or the stack, update this file in the same change.
