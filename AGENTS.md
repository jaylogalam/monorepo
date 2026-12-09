# Agent instructions

This repo is a monorepo that holds several unrelated projects. Work on one project at a time, and only touch that project's files.

## 1. Identify the Project Being Worked On

Before reading code or editing anything, if a user did not specify the app to be worked on and you are unsure, ask for confirmation before proceeding. Never guess.

## 2. Stay inside the project

This is specifically for code implementations and changes. Edit files and code only on the project's own folder. Do not edit other projects' folders and files to fix something you notice there. If something outside the project needs a change, tell the user instead of making it. Only read shared codes if necessary. Before using or changing shared code (`packages/*`), read that package's README, found in the Packages list in `README.md`.

## 3. Commit Changes

Make every change on its own branch from `dev`: one branch per plan, `<app>/NNN-<short-name>` (named after the plan file), holding both the plan and its implementation. Merge it into `dev` with `git merge --no-ff` only once its checks pass and the user approves the merge.

Before every commit:

1. Review all changes thoroughly: read the full diff of what you are about to commit, and check that it is correct, complete, and only touches the project's files.
2. Update the project's docs to match the changes, following section 4, plus the READMEs (where files live, how to run things). Update docs only at this point, never in the middle of the work.
3. Commit only after both steps are done.

# Rules

- Run commands for your project only, with `pnpm --filter <package-name> <script>`.
