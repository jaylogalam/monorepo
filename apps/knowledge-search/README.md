# Knowledge Search

A web app where a company's staff ask questions about its internal documents and get answers that cite the document and page or heading. Built only on free services.

## Docs

- [PRD.md](PRD.md): what the app does and why.
- [ARCHITECTURE.md](ARCHITECTURE.md): how it is built.
- [PROJECT.md](PROJECT.md): status, open decisions, and plans.
- [PHASES.md](PHASES.md) and [plans/](plans/): build order and each increment's plan.

## Parts

| Part    | Folder    | Package                   |
| ------- | --------- | ------------------------- |
| Web app | `web/`    | `knowledge-search-web`    |
| Server  | `server/` | `knowledge-search-server` |

## Local setup

1. `docker compose up -d` (Postgres with pgvector on port 5432).
2. Server: copy `server/.env.example` to `server/.env`, then `pnpm --filter knowledge-search-server migrate` and `pnpm --filter knowledge-search-server dev`. See [server/README.md](server/README.md).
3. Web: copy `web/.env.example` to `web/.env`, then `pnpm --filter knowledge-search-web dev`. See [web/README.md](web/README.md).
