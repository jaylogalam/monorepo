# <Product Name>: Phases

<!-- Every phase in build order, across all plans. A plan holds its phases' goal and starting state; phases refer to PRD.md and ARCHITECTURE.md by ID or section, never restating them.
- A new plan appends its phases with the next numbers; never renumber or reuse one.
- A phase is frozen once its plan is done; a dropped phase keeps its subsection, marked "Dropped in plan <NNN>".
- P1 is always the walking skeleton: setup plus a minimal version deployed end to end (CI, hosting, health check), so every later phase ships live. -->

**Rules:**

- Every phase ends with lint, type checks, and its tests passing.

# 1. Order

<!-- A Mermaid flowchart and one sentence on what lets phases run in parallel; if none can, only "P1 to P<n> run in order." -->

# 2. Phases

<!-- One "P<n>: <name>" subsection each. Header fields: Status (not started, in progress, done, dropped), Plan (link), Description (one sentence on what the phase gives), Requirements (IDs and ranges). Then "Needs Qn" when blocked; Outputs: numbered, what must exist, never how; Tests: one per line, input → expected result; Done when: an observable check. -->

## P1: Walking skeleton

**Status:** not started  
**Plan:** [001](plans/001-project-setup-and-deployment.md)  
**Description:** <One sentence on what the phase gives.>  
**Requirements:** <IDs, e.g. NFR-13, NFR-15>

**Outputs:**

1. <What must exist when the phase is done.>

**Tests:**

1. <Input> → <expected result>.

**Done when:** <observable check>.
