# <Product Name>: Phases

<!-- The build order, written once at the first planning, after ARCHITECTURE.md. It shows how the work splits among developers and which phases can run in parallel. Phases refer to PRD.md and ARCHITECTURE.md by ID or section, never restating them; how each phase is built comes later, in the detailed docs. Status lives in PROJECT.md.
- Before writing, ask the user two questions, each with a suggested answer that fits the team size and the PRD and a short reason; accept any answer, including ones not listed:
  1. Which SDLC the team uses, e.g. agile, RAD, Scrum, Kanban, or waterfall.
  2. How big each phase is. Examples: one small feature per phase, built by one developer, with independent phases running in parallel; or a larger phase the whole team works on together, split into tasks (not necessarily features) shared among the developers.
- Record both answers in Rules, and cut every phase to the chosen size.
- Every FR and NFR belongs to at least one phase; a requirement split across phases names its part in parentheses, e.g. "FR-1 (Google)".
- P1 is always the walking skeleton: project setup and deployment end to end with the frontend left as the framework template, plus a connection check and tests showing that every service the app uses is reachable. -->

**Rules:**

- Every phase ends with lint, type checks, and its tests passing.
- <Phase size, e.g. "Each phase is one small feature that one developer builds and ships to production in one agile iteration.">
- A phase starts once every phase pointing to it in the Order chart is done.

# 1. Order

<!-- A Mermaid flowchart only: an arrow from each phase to every phase that needs it. Phases with no path between them run in parallel. -->

# 2. Phases

<!-- One "P<n>: <name>" subsection each. Header fields: Description (one sentence on what the phase gives), Requirements (IDs and ranges), then Needs (Qn) when blocked. Outputs: numbered, what must exist, never how; Tests: one per line, input → expected result; Done when: an observable check. -->

## P1: Walking skeleton

**Description:** The project is set up and deployed end to end with the unchanged web framework template, and a connection check shows that every service is reachable.  
**Requirements:** <IDs, e.g. NFR-4, NFR-13>

**Outputs:**

1. <Each part exists with a README of run commands; the web app is the unchanged framework template.>
2. <A health check, and a connection check that reports whether each service is reachable.>
3. <Each part is deployed, and CI runs lint, type checks, and tests on every pull request.>

**Tests:**

1. <Every service reachable> → <each reported as connected>.
2. <One service misconfigured> → <that service reported as failing with the reason>.

**Done when:** <the production URL shows the template page, and the connection check reports every production service as connected>.
