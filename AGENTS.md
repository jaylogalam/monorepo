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

## 4. Commit Changes

Before every commit:

1. Review all changes thoroughly: read the full diff of what you are
   about to commit, and check that it is correct, complete, and only
   touches the project's files.
2. Update the project's docs to match the changes (where files live,
   how to run things, the stack, a feature's status). Update docs only
   at this point, never in the middle of the work.
3. Commit only after both steps are done.

# Rules

- Run commands for your project only, with `pnpm --filter <package-name> <script>`.
