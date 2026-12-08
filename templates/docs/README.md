# Project doc templates

The format and structure of every app's docs in `apps/<app>/`. Whichever skill or agent writes a doc, the template decides its file name, location, sections, order, and ID scheme. A skill decides only how the content is gathered (an interview, a codebase analysis). Where a skill's own format differs, the template wins: fold its extra content into the matching section, or leave it out.

| Template                           | Copy to                          | When                              |
| ---------------------------------- | -------------------------------- | --------------------------------- |
| [PRD.md](PRD.md)                   | `apps/<app>/PRD.md`              | A new app or release, version 1.0 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | `apps/<app>/ARCHITECTURE.md`     | With the PRD                      |
| [PROJECT.md](PROJECT.md)           | `apps/<app>/PROJECT.md`          | With the PRD                      |
| [plan.md](plan.md)                 | `apps/<app>/plans/NNN-<name>.md` | Each increment, numbered in order |

The rules for keeping the docs current (versions, tags, closing plans) are in section 4 of `AGENTS.md`.

# Filling a template

1. Copy it, replace every `<…>` placeholder, and fill each section.
2. Keep the HTML comment above each section; it says what the section holds.
3. Never add, remove, rename, or reorder sections, or change an ID scheme.
4. A new app also needs a row in the root `README.md` and its own `README.md`.

# Writing style

## Length

The PRD is about 2,000 to 3,000 words, not counting comments; a reader gets through it in ten minutes. Scale these counts with the app's size, but stay near them, and move detail to a plan when a section grows past them.

| Section            | Size                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| Summary            | 2 or 3 sentences, about 45 words.                                                       |
| Problem            | One opening sentence, 3 bullets of one sentence each, one closing sentence.             |
| Scenarios          | 3 to 5 stories of 1 or 2 sentences; the last is a case where the app can't help.        |
| Goals              | 3 to 5 goals of 10 to 15 words.                                                         |
| Non-goals          | 4 to 6 bullets of under 15 words.                                                       |
| Scope (2.1 to 2.4) | 4 to 6 items each, one or two sentences per item.                                       |
| Functional         | 6 to 12 rows in 2 to 4 sections, 10 to 25 words per row.                                |
| Non-functional     | 8 to 14 rows across the quality areas that matter, one sentence each.                   |
| Glossary           | 4 to 8 terms, one sentence each.                                                        |
| Tech Stack         | One row per layer, 8 to 14 rows.                                                        |
| System Overview    | 4 to 7 parts, one bullet of 1 or 2 sentences per part.                                  |
| Main Flows         | 1 to 3 flows of 6 to 12 nodes, labels of 2 to 5 words, one sentence after each diagram. |
| Deployment         | One row per environment; 4 to 8 rules; release steps as a numbered list.                |
| Observability      | One row per signal, 4 to 6 rows; one line on what is never recorded; alerts.            |
| Open Decisions     | One row per open item; 2 to 4 short options separated by semicolons.                    |
| Risks              | 5 to 8 rows, one sentence per cell.                                                     |

## Tone

1. Plain and factual, present tense. No marketing words, hedging, or filler.
2. One word per concept, used everywhere: "the user" (or "the owner") does things, "the app" responds. Words with a specific meaning go in the Glossary.
3. Requirements start with their subject: "The user can …" for actions, "The app …" or "Each <thing> …" for behavior. Constraints use "must"; goals are outcomes from the user's side.
4. Concrete over abstract: examples in parentheses, real limits ("up to 20 MB each"), exact messages the user sees ("not in your documents").
5. Numbers in digits with units and thousands separators: "2 s", "360 px", "1,000 documents", "95%".
6. Cross-references by ID in parentheses: "(FR-8)", "(NFR-6)", "(Q8)", "(Out of Scope 3)".
7. Bold only for header fields and part names in System Overview.

## Level of detail

1. The PRD describes behavior the user can observe, never implementation: no endpoints, tables, libraries, or code names. Tools are named only in Constraints, when fixed.
2. One behavior per functional requirement, with its failure case in the same row.
3. Every non-functional requirement has a measurable target and says how it is measured when that isn't obvious. Guesses end in "(estimate)"; unknowns read "to be set".
4. Every assumption says what changes if it is wrong, pointing at the affected item.
5. Diagrams show the order of steps and failure branches (dotted `-. error .->` edges), not data formats or retries.
6. Every risk mitigation names the requirement or decision it relies on.

# Checks before committing a doc

1. IDs are in order; none is renumbered or reused after PRD 1.0.
2. PRD sections refer only to earlier sections.
3. Every goal is in Goal Coverage, and every ID a doc cites exists.
4. Every "Not decided yet", "not set yet", and "to be set" has an Open Decisions row, and every row points back to something.
5. Nothing appears in both Non-goals and Out of Scope.
6. Every Mermaid diagram renders: `npx -y @mermaid-js/mermaid-cli -i <doc>.md -o out.md` (delete the output afterwards).
7. `pnpm exec prettier --check <doc>.md` passes.
