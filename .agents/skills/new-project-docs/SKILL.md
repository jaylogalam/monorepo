---
name: new-project-docs
description: Use when planning a new app or project ("plan apps/x", "draft docs for a new project", "scope and features"). Produces overview docs in .docs/<project>/ (scope, features, architecture) step by step with the user. Planning only; never implements code.
---

# New Project Docs

Plan a new project and write its overview docs: what it covers, its features, and how it fits together. The docs live at the repo root in `.docs/<project>/` and are an overview, not a reference for the code.

## Rules

- **Plan only.** Do not write or change app code, even if the user says "implement" mid-session; confirm first. Record decisions in the docs instead.
- **One step at a time.** Finish each step below, show the result, and let the user adjust before moving on. Expect many small follow-up edits; apply exactly what is asked and nothing more.
- **Decisions come from the user.** Read the repo for context, but product choices are asked, not guessed. Use short forms with your recommendation preselected.
- **Mark what is open.** Anything not decided says "not decided yet" / "not chosen yet" in the text. Never present a guess as a decision; when you add detail the user didn't give, say so in your reply.
- **Fit the project.** The sections, headings, and diagram types below are a starting point, not a template. Choose what the project needs and follow the user's changes to structure over these defaults.
- **Plain language.** Short sentences, no jargon the user didn't use. Prefer numbered lists over tables.
- **Keep docs consistent.** When a decision changes, update every place it appears (scope, features, diagrams, other diagrams' lines). Flag contradictions between files instead of leaving them.
- **Check facts against the repo** (package names, existing endpoints, services) and flag mismatches.
- **Render every mermaid diagram** before reporting (`npx -y @mermaid-js/mermaid-cli -p <puppeteer.json with executablePath of system chromium> -i x.mmd -o x.svg`), then delete the render files.
- **Check internal links** (`features.md#3-ingestion` style anchors) resolve to real headings after any renumbering.

## Steps

### 1. Gather context

- Read the project folder: README, manifest, `src/`. Note if it is still a scaffold.
- Read related backends/servers and any existing docs (e.g. `servers/*/.docs/architecture.md`) for planned stack and purpose.
- Summarize what you found in one or two lines.

### 2. Decide scope and features

Ask the user the questions that shape this project, in one short form: which features it has (offer a recommended set; let them deselect), who uses it, and whatever else the project hinges on (inputs, platforms, integrations, and so on).

Respect the answers even if surprising, but point a surprise out once.

Then ask follow-ups one at a time as they come up (limits, behavior choices), and record each answer where it belongs.

### 3. Write `scope.md`

Describe what the project covers and its boundaries. Pick sections that fit the project (for example who it is for, supported inputs, limits); each section gets a short description and detail bullets. Link to any feature that changes a boundary.

Features belong in features.md, not scope.md (step 4).

### 4. Write `features.md`

List every feature as a numbered section. Each feature has, below its heading:

```md
**STATUS:** Not Started

**DEPENDENCIES:** None
```

followed by a short description and details in whatever form suits the feature.

- `STATUS` is all caps. For a new project every feature starts as **Not Started**; the other values are **In Progress** and **Done**.
- `DEPENDENCIES` lists only direct prerequisites as links to their headings, or `None`.
- Order features by build order: every feature comes after its dependencies, and features buildable sooner come first. Renumber headings and fix every anchor link after reordering.
- Details cover what the user does and sees, errors, and edge cases. Mark open points as not decided.

### 5. Write `architecture.md`

A high-level overview of the system: the main parts and how they connect, usually as one mermaid diagram. Not every function, module, or per-feature flow (those go in features.md).

### 6. Add a flow diagram to each feature

Start with feature 1 only. Show it and wait for the user's changes before doing the rest; then apply the agreed style to all other features.

Pick the diagram that shows where each step happens across the parts of the system, for example a `sequenceDiagram` with one column per part (user, frontend, backend, storage, database, external services). Include only the parts that feature uses, and show the error paths and status changes the details describe.

After drawing, flag gaps the diagram exposes: partial failures, parts a diagram uses that architecture.md doesn't show, and choices you made that the user didn't.

### 7. Place the docs and add the index

- Docs live at the repo root: `.docs/<project>/scope.md`, `features.md`, `architecture.md`.
- Keep `.docs/README.md` as the index: a short note that these are project overviews, and a list linking to each project's docs. Add each new project to the list.
