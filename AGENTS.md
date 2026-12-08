# Agent instructions

This repo is a monorepo that holds several unrelated projects.
Work on one project at a time, and only touch that project's files.

## 1. Identify the Project Being Worked On

Before reading code or editing anything, if a user did not specify
the app to be worked on and you are unsure, ask for confirmation
before proceeding. Never guess.

## 2. Read the Project Documentation First

Find the project in the lists in `README.md` (apps, packages,
templates) and read the README it links to before anything else. It
says what the project is, where its code lives, how to run and check
it, and the rules for working on it. Then open only the docs and code
the task needs.

## 3. Stay inside the project

This is specifically for code implementations and changes. Edit files
and code only on the project's own folder. Do not edit other projects'
folders and files to fix something you notice there. If something
outside the project needs a change, tell the user instead of making it.
Only read shared codes if necessary. Before using or changing shared
code (`packages/*`), read that package's README, found in the Packages
list in `README.md`.

## 4. Keep the Project Docs Current

Each app keeps its docs at its root, `apps/<app>/`, next to its parts
(`web/`, `server/`). Each fact lives in one file; the others refer to
it by ID (G-n, FR-n, NFR-n, Qn) or section. Every doc follows its
template in `templates/docs/`, which sets its location, sections, IDs,
and style. A skill used to write a doc supplies only the process;
where its own format differs, the template wins.

| File              | Holds                                                                                          | Changes when                                 |
| ----------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `PRD.md`          | Why and what: goals, scope, requirements, glossary. Versioned.                                 | Rarely; each change is a new version         |
| `ARCHITECTURE.md` | How it is built: stack, overview, flows, data model, API, deployment, observability, decisions | A plan ships something or a decision is made |
| `PROJECT.md`      | Where it stands: plans index, requirement status, open decisions, risks                        | Every increment                              |
| `plans/NNN-*.md`  | How one increment gets built                                                                   | Frozen once done, except Outcome             |

1. Work from the active plan. A new feature starts as a new plan
   (next number, status draft); if it adds or changes requirements,
   the PRD changes first and the plan names the PRD version it targets.
2. A change to a goal, scope item, requirement, or glossary term is a
   PRD revision: bump the version (major for a new release, minor
   otherwise), add a Revision History row with the reason, and after
   the commit tag it `<app>/prd-v<version>`. Never renumber or reuse
   an ID; a removed item keeps its row, marked "Removed in <version>".
3. A shipped endpoint, table, or stack choice goes into
   `ARCHITECTURE.md` in the same change.
4. A decided open decision: a technical one moves from `PROJECT.md` to
   Decisions in `ARCHITECTURE.md` with its Qn and reason; a product
   one is written into `PRD.md` as a new version.
5. Closing a plan: fill its Outcome, set its status to done, and update
   the plans index and requirement status in `PROJECT.md`.

## 5. Commit Changes

Before every commit:

1. Review all changes thoroughly: read the full diff of what you are
   about to commit, and check that it is correct, complete, and only
   touches the project's files.
2. Update the project's docs to match the changes, following section
   4, plus the READMEs (where files live, how to run things). Update
   docs only at this point, never in the middle of the work.
3. Commit only after both steps are done.

# Rules

- Run commands for your project only, with `pnpm --filter <package-name> <script>`.
