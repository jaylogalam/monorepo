# Project doc templates

Format and structure of the four docs every app in `apps/<app>/` starts with. Together they give an overview of the system being built and guide the work: short, easy to read, and with one source of truth for each fact. Detailed docs come later, as the work needs them.

The template sets each doc's file name, location, sections, order, and ID scheme; a skill only decides how content is gathered (an interview, a codebase analysis). Where a skill's format differs, the template wins: fold extra content into the matching section, or leave it out.

| Order | Template | Copy to | Holds |
| --- | --- | --- | --- |
| 1 | [PRD.md](PRD.md) | `apps/<app>/PRD.md` | What the app does and why, its requirements, and its main flows |
| 2 | [ARCHITECTURE.md](ARCHITECTURE.md) | `apps/<app>/ARCHITECTURE.md` | How it is built: decisions, stack, parts, limits, deployment, failures, and risks |
| 3 | [PHASES.md](PHASES.md) | `apps/<app>/PHASES.md` | The build order as small features, and which run in parallel |
| 4 | [PROJECT.md](PROJECT.md) | `apps/<app>/PROJECT.md` | Where the project stands: open decisions, requirement status, and manual checks |

# Starting a project

1. Write the four docs in order, PRD → ARCHITECTURE → PHASES → PROJECT, with the grill-me agent skill; each doc builds on the ones before it. Before PHASES, ask the user which SDLC the team uses and how big each phase is, each with a suggested answer (PHASES.md template comment).
2. A new app also needs a row in the root `README.md` and its own `README.md`.
3. Build P1 first: project setup and the walking skeleton deployment, with the frontend left as the framework template and a connection check for every service.
4. Keep the docs current as the work goes: the PRD bumps its version when requirements change, ARCHITECTURE.md follows the agreed design, and PROJECT.md records status after every phase.

# Filling a template

1. Copy it, replace every `<…>` placeholder, and fill each section.
2. Delete every HTML comment. Comments stay only in the templates, so finished docs are cheap to read; before writing or changing a section, read its comment here.
3. Never add, remove, rename, or reorder sections, or change an ID scheme.
4. Each fact lives in one doc; the others refer to it by ID or section.

# Writing style

## Length

Sizes limit how long each item is, not how many there are. Requirements, parts, phases, and other facts the app needs are never cut or merged to fit; write one per behavior. Only the narrative sections have a target count. When an item grows past its size, leave the detail for the detailed docs.

| Doc | Section | Size |
| --- | --- | --- |
| PRD | Summary | 2 or 3 sentences, about 45 words. |
| PRD | Problem | One opening sentence, 3 one-sentence bullets, one closing sentence. |
| PRD | Solution | One paragraph of 2 to 4 sentences per role. |
| PRD | Users | One sentence per cell. |
| PRD | Scenarios | 3 to 5 stories of 1 or 2 sentences; the last is a case where the app can't help. |
| PRD | Goals | 3 to 5 goals of 10 to 15 words. |
| PRD | Non-goals | Bullets of under 15 words. |
| PRD | Scope (2.1 to 2.4) | 1 or 2 sentences per item. |
| PRD | Functional | 10 to 25 words per row. |
| PRD | Non-functional | One sentence per row. |
| PRD | Main Flows | One diagram per core flow, labels of 2 to 6 words, one Covers line each. |
| PRD | Glossary | One sentence per term. |
| ARCHITECTURE | Decisions | One row per decision, one sentence per cell. |
| ARCHITECTURE | Tech Stack | One row per layer. |
| ARCHITECTURE | System Overview | One bullet of 1 or 2 sentences per part. |
| ARCHITECTURE | Limits and Quotas | One row per limit, one sentence per cell. |
| ARCHITECTURE | Deployment | One row per environment; 1 or 2 sentences per rule; release steps as a numbered list. |
| ARCHITECTURE | Failure Modes | One row per situation, 1 or 2 sentences per cell. |
| ARCHITECTURE | Observability | One row per signal; one line on what is never recorded; alerts. |
| ARCHITECTURE | Risks | One row per risk, one sentence per cell. |
| PHASES | Each phase | One-sentence description; one sentence per output and per test. |
| PROJECT | Open Decisions | One row per open item; 2 to 4 short options separated by semicolons. |
| PROJECT | Requirements | One row per range of IDs that share status and notes. |
| PROJECT | Manual checks | One bullet per check, 1 to 3 sentences. |

## Tone

1. Plain, factual, present tense; no marketing words, hedging, or filler.
2. One word per concept: "the user" (or a role from Users, e.g. "the admin") acts, "the app" responds. Words with a specific meaning go in the Glossary.
3. Requirements start with their subject: "The user can …" for actions, "The app …" or "Each <thing> …" for behavior. Constraints use "must"; goals are outcomes from the user's side.
4. Concrete: examples in parentheses, real limits ("up to 20 MB each"), exact messages the user sees ("not in your documents").
5. Numbers in digits with units and thousands separators: "2 s", "360 px", "1,000 documents", "95%".
6. Cross-references by ID in parentheses: "(FR-8)", "(NFR-6)", "(Q8)", "(Out of Scope 3)"; consecutive IDs as a range: "FR-1 to FR-6".
7. Bold only for header fields and part names in System Overview.

## Level of detail

1. The PRD describes behavior the user can observe, never implementation: no endpoints, tables, libraries, or code names. Tools appear only in Constraints, when fixed, and Main Flows name only the app's parts.
2. One behavior per functional requirement, with its failure case in the same row.
3. Every non-functional requirement has a measurable target, and says how it is measured when that isn't obvious.
4. An undecided choice reads "Not decided yet (Qn)", an unknown value "to be set (Qn)"; a guess ends in "(estimate)".
5. Every assumption says what changes if it is wrong, naming the affected item.
6. Diagrams show step order and failure branches (dotted `-. error .->` edges in flowcharts, `alt` blocks in sequence diagrams), not data formats or retries.
7. Each value is written once, in the doc that owns it; the others refer to it.
8. Every test names its input and the result a user or client can observe.
9. Every risk mitigation names the requirement, decision, or phase it relies on.

# Checks before committing a doc

1. IDs are in order; none is renumbered or reused after PRD 1.0.
2. PRD sections refer only to earlier sections.
3. Every goal is in Goal Coverage, and every ID a doc cites exists.
4. Every "Not decided yet" and "to be set" has an Open Decisions row, and every row is referenced.
5. Nothing appears in both Non-goals and Out of Scope.
6. Every Mermaid diagram renders: `npx -y @mermaid-js/mermaid-cli -i <doc>.md -o out.md` (delete the output afterwards).
7. `pnpm exec prettier --check <doc>.md` passes. The root `.prettierrc` sets `proseWrap: never` for Markdown, which keeps wide tables unpadded.
8. No HTML comments remain.
9. Every FR and NFR belongs to at least one phase in PHASES.md and has a row in PROJECT.md Requirements.
