---
name: mvp-prd
description: Use whenever the user states an app idea, such as "I want to build an X", "I want to make a X app", "let's build X", "app idea: X", or asks for a PRD or MVP requirements. The idea alone is enough to start; do not wait for a "PRD" request. Interviews the user with multiple-choice forms (never a blank page), then writes apps/<app>/.docs/PROJECT.md from the skill's bundled template. Planning only; never implements code.
---

# MVP PRD

Turn an app idea into a PRD for its first release (the MVP): why it exists, what it must do, and what it is built with. The PRD is the basis for later implementation plans and phases.

**Start immediately.** The user only types "I want to build an X". Do not ask them to rephrase, describe more, or confirm they want a PRD. Read the template, check the repo (step 1), and send the first `ask` form in your next message. Every question after that is a choice.

- **Structure:** [template.md](template.md). Copy it to the output path, replace the `<…>` placeholders, and fill each section. Its HTML comments say what each section holds and its conventions (IDs, list vs table, "not set yet"). Follow them exactly.
- **Style:** [Writing style](#writing-style) below sets the length, tone, and level of detail.
- **Output:** `apps/<app>/.docs/PROJECT.md`, keeping the template's comments in place above each section.

Read the template before asking anything.

## Writing style

Quoted phrases below come from a past PRD and only show the style. Never reuse their content.

### Length

The whole PRD is about 2,000 to 3,000 words, not counting the template comments. A reader gets through it in ten minutes. Scale the counts below with the app's size, but stay near them; when a section grows past them, move detail to later docs.

| Section             | Size                                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1 Summary         | 2 or 3 sentences, about 45 words.                                                                                                                                            |
| 1.2 Problem         | One opening sentence, 3 bullets of one sentence each, one closing sentence. About 80 words.                                                                                  |
| 1.3 Scenarios       | 3 to 5 numbered stories of 1 or 2 sentences each; the last is the case where the app can't help.                                                                             |
| 1.4 Goals           | 3 to 5 goals of one line each (10 to 15 words).                                                                                                                              |
| 1.5 Non-goals       | 4 to 6 bullets of under 15 words, some with a short reason or alternative.                                                                                                   |
| 2.1 to 2.4          | 4 to 6 items each, one or two sentences per item.                                                                                                                            |
| 3.1 Functional      | 6 to 12 rows in 2 to 4 sections, 10 to 25 words per row.                                                                                                                     |
| 3.2 Non-functional  | 8 to 14 rows across the quality areas that matter (performance, scalability, accuracy, reliability, privacy, security, usability, cost, maintainability), one sentence each. |
| 3.3 Goal Coverage   | One row per goal.                                                                                                                                                            |
| 4.1 Tech Stack      | One row per layer, 8 to 14 rows. Versions as major or minimum only ("React 19", "FastAPI 0.165+", "Not pinned").                                                             |
| 4.2 System Overview | 4 to 7 parts in the diagram, one bullet of 1 or 2 sentences per part.                                                                                                        |
| 4.3 Main Flows      | 1 to 3 flows of 6 to 12 nodes, node labels of 2 to 5 words, one sentence after each diagram.                                                                                 |
| 5 Open Decisions    | One row per open item; options are 2 to 4 short choices separated by semicolons.                                                                                             |
| 6 Risks             | 5 to 8 rows, one sentence per cell.                                                                                                                                          |
| 7 Glossary          | 4 to 8 terms, one sentence each.                                                                                                                                             |

### Tone

- Plain and factual, present tense. No marketing words ("seamless", "powerful", "revolutionary"), no hedging, no filler.
- Name the actors the same way everywhere: "the user" (or "the owner") does things, "the app" responds. Pick one word per concept and keep it; list it in the Glossary when it has a specific meaning.
- Requirements start with their subject: "The user can …" for actions, "The app …" or "Each <thing> …" for behavior. Constraints use "must"; goals are outcomes phrased from the user's side ("Find the right passage …", "Never present …").
- Concrete over abstract: give examples in parentheses ("PDFs (papers, contracts, manuals)"), real limits ("up to 20 MB each"), and exact messages the user sees ("not in your documents").
- Numbers use digits with units and thousands separators: "2 s", "2 min", "360 px", "1,000 documents", "95%".
- Cross-reference with IDs in parentheses: "(FR-8)", "(NFR-6)", "(Q8)", "(Out of Scope 3)", "assumption 2".
- Bold only for the header fields and for part names in the System Overview bullets; italics at most once or twice for emphasis.

### Level of detail

- Sections 1 to 3 describe behavior the user can observe, never implementation: no endpoints, tables, libraries, or code names. Tools and services are named only in Constraints (when fixed) and section 4.
- One behavior per functional requirement, with its failure case in the same row ("… are rejected with a reason").
- Every non-functional requirement has a measurable target and says how it is measured when that is not obvious ("measured on a fixed set of test questions"). Guesses end in "(estimate)"; unknowns say "to be set".
- Each assumption names what changes if it is wrong, pointing at the affected item ("OCR (Out of Scope 3) moves into the MVP").
- Diagrams show order of steps and failure branches (dotted `-. error .->` edges), not data formats or retries. Detail beyond that goes in later design docs.
- Each risk mitigation names the requirement or decision it relies on.

## Rules

- **Plan only.** Do not scaffold or write app code. If the app folder does not exist, create only `apps/<app>/.docs/PROJECT.md`, and tell the user the app is not yet listed in the root `README.md`.
- **Product before tech.** Ask about users, problem, and scope first; tech questions come last. Any layer the user leaves open becomes a "Not decided yet" row and an Open Decisions row.
- **Ask, don't guess, product decisions.** Infer what the idea already says and skip those questions. Anything you fill in yourself is marked in your reply as your suggestion, never presented as the user's decision.
- **Choices, always.** Every question is a radio group, checkbox group, or `<select>` with options you wrote for this idea, so the user clicks instead of types. Write 2 to 5 concrete candidates from the idea, the repo, the `tech-stack` skill, and common practice for this kind of app; preselect your recommendation and give each option a few words of reason. Never ask a bare free-text question, and never ship generic options ("feature A", "Other kind of user"). The `ask` form adds an "Other" free-text answer to every radio and checkbox group by itself, so never add your own "Other" option or text field; that is the only place the user needs to type. Use a free-text or number input only for a value that cannot be listed (a date, a budget figure) and then put a suggested value in it. Questions in [questions.md](questions.md) that read as free text are prompts for you to turn into choices.
- **One round at a time.** Each form has at most 5 questions, with your recommendation preselected; a round uses more than one form only when [questions.md](questions.md) says so. Summarize the answers in one or two lines before the next round.
- **Always allow "Not sure yet".** Add it as an option wherever a choice can be postponed. That answer becomes "Not decided yet" / "not set yet" in the text and a row in Open Decisions, with options and what it blocks.
- **Keep the MVP small.** The MVP is the smallest release that proves the core value. When a feature is not needed for that, propose deferring it (Out of Scope). When something will never fit the product, propose it as a Non-goal. Push back once on scope creep, then follow the user's call.
- **Problem, not solution.** If the user describes the problem in terms of their solution ("there's no app that does X"), offer likely things that go wrong for the user today as choices.
- **Measurable.** Every requirement is observable and testable. Propose concrete targets for non-functional requirements; mark guesses "(estimate)" and unknowns "to be set".
- **Plain language.** Short sentences, no jargon the user didn't use.

## Steps

### 1. Intake

The idea is the user's first message. Never ask for it again, and never ask a free-text "describe the idea" question. Infer what you can (the likely user, problem, and core features) and use it to write the options in every later form. If the message is a single noun ("a habit tracker"), that is still enough: offer interpretations as choices in round 1.

Then settle the app name and folder (`apps/<kebab-name>`): propose 2 to 4 names as a radio group in the first form, preselecting the best. Check `apps/` and `README.md` for an existing project with that name first, and leave taken names out. If the user is working on an existing app, read its `README.md` and `.docs/` first and treat what they say as decided.

### 2. Interview

Run the rounds in [questions.md](questions.md) in order. Skip any question the idea or an earlier answer already settles, and drop a whole round if nothing in it is open. Turn the bank's generic options into options specific to this idea (for example, list the actual candidate features, not "feature A").

After the last round, list in one message anything still contradictory or vague (for example, a goal no feature supports, or a feature that serves no goal) and ask about it once.

### 3. Draft

Write the full PRD in one pass, section by section in template order:

1. **Overview (1.x).** Summary from the intake; Problem from round 1; Scenarios from round 1, including at least one case where the app can't help; Goals as user outcomes without numbers; Non-goals after "Never planned:".
2. **Scope (2.x).** In Scope covers users, data types and limits, scale, and platforms (not features). Out of Scope lists deferred features after "Deferred to a later release:". Constraints read "Topic: condition". Every assumption ends with "If wrong:".
3. **Requirements (3.x).** One behavior per FR row, grouped by feature area, error and limit cases included. NFRs with targets. Goal Coverage maps every goal to at least one requirement, with "Met when" in plain words and no numbers.
4. **Architecture (4.x).** Tech Stack rows for every layer the app needs; unchosen layers read "Not decided yet". System Overview diagram plus one bullet per part. One Main Flows diagram per core flow, failure branches included, each followed by the requirement IDs it covers.
5. **Open Decisions (5).** One row per "not decided" / "not set" / "to be set" item in the document, with options and what it blocks.
6. **Risks (6).** From round 6 plus the risks the requirements imply (data loss, privacy leaks, third-party cost or outages, the core feature not working well enough). Each mitigation names the requirement or decision it relies on.
7. **Glossary (7).** Domain terms and any word the PRD uses in a specific sense.

### 4. Check

Before showing the draft, fix any failure in this list:

- IDs (G-n, FR-n, NFR-n, Qn) are in order with no gaps.
- Sections refer only to earlier sections, never later ones.
- Every goal appears in Goal Coverage; every FR and NFR it lists exists.
- Every "Not decided yet", "not set yet", and "to be set" has an Open Decisions row, and every row points back to something in the document.
- Nothing appears in both Non-goals and Out of Scope.
- No feature or number appears that the user did not give or accept; your own suggestions are listed in your reply.
- Every Mermaid diagram renders: `npx -y @mermaid-js/mermaid-cli -p <puppeteer.json with executablePath of the system chromium> -i x.mmd -o x.svg`. Delete the render files afterwards.
- `pnpm exec prettier --check apps/<app>/.docs/PROJECT.md` passes (run `--write` if it doesn't).

### 5. Review with the user

Show the file path and a short list of: your suggestions the user did not state, the open decisions, and the assumptions that would change the plan most if wrong. Apply the user's edits exactly. When an answer changes, update every place it appears (requirements, coverage, flows, open decisions, risks) and re-run step 4.

When the review is done, offer once to record the chosen Tech Stack entries in the `tech-stack` skill, following its Updating rules.
