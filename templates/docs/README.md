# Project doc templates

Format and structure of every app's docs in `apps/<app>/`. The template sets each doc's file name, location, sections, order, and ID scheme; a skill only decides how content is gathered (an interview, a codebase analysis). Where a skill's format differs, the template wins: fold extra content into the matching section, or leave it out.

| Template | Copy to | When |
| --- | --- | --- |
| [PRD.md](PRD.md) | `apps/<app>/PRD.md` | A new app or release, version 1.0 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | `apps/<app>/ARCHITECTURE.md` | With the PRD |
| [PROJECT.md](PROJECT.md) | `apps/<app>/PROJECT.md` | With the PRD |
| [PHASES.md](PHASES.md) | `apps/<app>/PHASES.md` | With the first plan; each plan appends its phases |
| [plan.md](plan.md) | `apps/<app>/plans/NNN-<name>.md` | Each increment, numbered in order; a new app starts with `001-project-setup-and-deployment.md` |

Keeping docs current (versions, tags, closing plans): section 4 of `AGENTS.md`.

# Filling a template

1. Copy it, replace every `<…>` placeholder, and fill each section.
2. Delete every HTML comment. Comments stay only in the templates, so finished docs are cheap to read; before writing or changing a section, read its comment here.
3. Never add, remove, rename, or reorder sections, or change an ID scheme.
4. A new app also needs a row in the root `README.md` and its own `README.md`.
5. A new app writes PRD.md, ARCHITECTURE.md, and PROJECT.md first, then its first plan, `plans/001-project-setup-and-deployment.md`, with PHASES.md: project setup and the walking skeleton deployment, built by P1.

# Writing style

## Length

Sizes limit how long each item is, not how many there are. Requirements, rules, parts, modules, and other facts the app needs are never cut or merged to fit; write one per behavior. Only the narrative sections have a target count. When an item grows past its size, move the detail to Design Rules or a plan.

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
| PRD | Glossary | One sentence per term. |
| ARCHITECTURE | Tech Stack | One row per layer. |
| ARCHITECTURE | Code Layout | Two levels deep, a comment of under 10 words per folder. |
| ARCHITECTURE | System Overview | One bullet of 1 or 2 sentences per part. |
| ARCHITECTURE | Components | One row per module, one sentence for its role. |
| ARCHITECTURE | Main Flows | One diagram per core flow, labels of 2 to 6 words, one Covers line each. |
| ARCHITECTURE | Design Rules | 1 or 2 sentences per rule. |
| ARCHITECTURE | Data Model | One ER diagram; one row per table, key columns only. |
| ARCHITECTURE | API | One row per endpoint group; one line per stream event and error code. |
| ARCHITECTURE | Security | 1 or 2 sentences per rule. |
| ARCHITECTURE | Limits and Quotas | One row per limit, one sentence per cell. |
| ARCHITECTURE | Configuration | One row per setting or group of related settings. |
| ARCHITECTURE | Deployment | One row per environment; 1 or 2 sentences per rule; release steps as a numbered list. |
| ARCHITECTURE | Failure Modes | One row per situation, 1 or 2 sentences per cell. |
| ARCHITECTURE | Observability | One row per signal; one line on what is never recorded; alerts. |
| ARCHITECTURE | Testing | One line on good tests; one row per seam; one line each on untested parts and CI. |
| ARCHITECTURE | Decisions | One row per decision, one sentence per cell. |
| ARCHITECTURE | Risks | One row per risk, one sentence per cell. |
| PROJECT | Open Decisions | One row per open item; 2 to 4 short options separated by semicolons. |
| PROJECT | Requirements | One row per range of IDs that share status, plan, and notes. |
| PHASES | Each phase | One-sentence description; one sentence per output and per test. |
| plan | Goal | 1 or 2 sentences and one Done when line. |
| plan | Before starting | 2 to 4 sentences. |
| plan | Implementation | A checklist: one `- [ ]` per task, grouped in subsections; grows as the plan changes. |
| plan | Developer steps | One subsection per step; none, or "None.", when there are no manual steps. |
| plan | Outcome | 3 to 8 sentences or bullets. |

## Tone

1. Plain, factual, present tense; no marketing words, hedging, or filler.
2. One word per concept: "the user" (or a role from Users, e.g. "the admin") acts, "the app" responds. Words with a specific meaning go in the Glossary.
3. Requirements start with their subject: "The user can …" for actions, "The app …" or "Each <thing> …" for behavior. Constraints use "must"; goals are outcomes from the user's side.
4. Concrete: examples in parentheses, real limits ("up to 20 MB each"), exact messages the user sees ("not in your documents").
5. Numbers in digits with units and thousands separators: "2 s", "360 px", "1,000 documents", "95%".
6. Cross-references by ID in parentheses: "(FR-8)", "(NFR-6)", "(Q8)", "(Out of Scope 3)"; consecutive IDs as a range: "FR-1 to FR-6".
7. Bold only for header fields and part names in System Overview.

## Level of detail

1. The PRD describes behavior the user can observe, never implementation: no endpoints, tables, libraries, or code names. Tools appear only in Constraints, when fixed. Modules, endpoints, tables, and settings go in ARCHITECTURE.md.
2. One behavior per functional requirement, with its failure case in the same row.
3. Every non-functional requirement has a measurable target, and says how it is measured when that isn't obvious.
4. An undecided choice reads "Not decided yet (Qn)", an unknown value "to be set (Qn)"; a guess ends in "(estimate)".
5. Every assumption says what changes if it is wrong, naming the affected item.
6. Diagrams show step order and failure branches (dotted `-. error .->` edges in flowcharts, `alt` blocks in sequence diagrams), not data formats or retries; those go in Design Rules and API.
7. Each value is written once: Design Rules name the setting, Configuration gives its default.
8. Every test names its input and the result a user or client can observe.
9. Every risk mitigation names the requirement, decision, or phase task it relies on.

# Checks before committing a doc

1. IDs are in order; none is renumbered or reused after PRD 1.0.
2. PRD sections refer only to earlier sections.
3. Every goal is in Goal Coverage, and every ID a doc cites exists.
4. Every "Not decided yet" and "to be set" has an Open Decisions row, and every row is referenced.
5. Nothing appears in both Non-goals and Out of Scope.
6. Every module named in Design Rules, Limits and Quotas, or Testing has a Components row, and every setting they name a Configuration row.
7. Every Mermaid diagram renders: `npx -y @mermaid-js/mermaid-cli -i <doc>.md -o out.md` (delete the output afterwards).
8. `pnpm exec prettier --check <doc>.md` passes. The root `.prettierrc` sets `proseWrap: never` for Markdown, which keeps wide tables unpadded.
9. No HTML comments remain.
