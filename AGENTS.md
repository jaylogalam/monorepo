# Agent instructions

This repo is a monorepo that holds several unrelated projects. Work on one project at a time, and only touch that project's files.

## 1. Find out which project you are working on

Before reading code or editing anything, work out the project from the user's request:

1. The user names the project (for example "Knowledge Search").
2. The user names a file or folder; the project is the one that owns that path (see the table below).
3. The current working directory is inside a project folder.

If none of these settles it, ask the user which project they mean. Never guess.

## 2. Read the project's docs first

Each documented project has an overview at `docs/<project>/overview.md`. It says what the project is, where its code lives, how to run and check it, and the rules for working on it. Read it before anything else, then open only the docs and code the task needs.

`docs/README.md` lists every documented project. If the project has no docs yet, say so and read its `README.md` and `package.json` instead.

## 3. Projects

| Project              | Code                                                             | Docs                                |
| -------------------- | ---------------------------------------------------------------- | ----------------------------------- |
| Knowledge Search     | `apps/knowledge-search`, `servers/fastapi`                       | `docs/knowledge-search/overview.md` |
| Inventory Management | `apps/inventory-management`                                      | None yet                            |
| Web                  | `apps/web`                                                       | None yet                            |
| Express server       | `servers/express`                                                | None yet                            |
| Vite React template  | `templates/vite-react` (starter for new apps; not run as an app) | None yet                            |

## 4. Stay inside the project

- Edit only the folders listed for your project, plus its docs in `docs/<project>/` and its own migrations, schema, and storage code in `db/`.
- Do not read or edit other projects' folders to "check how it's done" or to fix something you notice there. If something outside the project needs a change, tell the user instead of making it.
- Shared code needs care. `packages/ui` (`@workspace/ui`) is used by every app. Change it only when the task needs it, and tell the user which other apps the change affects.
- `db/` holds the tables, migrations, and storage code for every project. Read `db/README.md` before changing anything there, and touch only your project's schema and `db/storage/<project>/`.
- Root files (`package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.json`, `pnpm-lock.yaml`) affect every project. Change them only when the task needs it, and say so.
- Run commands for your project only, with `pnpm --filter <package-name> <script>`. Root `pnpm dev`, `pnpm build`, and similar commands run every project.

## 5. Keep docs and code in step

- Anything the docs mark as "not decided yet" or "not chosen yet" is an open question. Ask the user; do not pick an answer.
- When a change affects what the docs say (where files live, how to run things, the stack, a feature's status), update the project's docs in the same change.
- To plan a new project, use the `new-project-docs` skill. New project docs go in `docs/<project>/` and get added to `docs/README.md` and the table above.
