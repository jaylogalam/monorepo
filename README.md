# Introduction

This is a Vite monorepo template with shadcn/ui.

# Current projects

## Apps

Runnable projects.

- One folder per app, with a subfolder per part. (`web`, `server`, etc.)
- Package names are `<app>-<part>`, for example `<app>-web`.

1. [Knowledge Search](apps/knowledge-search/README.md): ask questions about company documents and get cited answers.

## Packages

Code shared by every app.

1. [UI (`@workspace/ui`)](packages/ui/README.md)

## Templates

Starters for new projects. They are copied or used as a guide, not run as apps.

1. [Vite React template](templates/vite-react/README.md)
2. [Express template](templates/express/README.md)
3. [Project doc templates](templates/docs/README.md): the format of every app's PRD, architecture, project status, phases, and plans.
