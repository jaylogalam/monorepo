# <Product Name>: Architecture

<!-- How the system is built for the current PRD version. Requirements and constraints are in PRD.md, open decisions (Qn) in PROJECT.md, build order in PHASES.md.
- Agreed design only; design not yet agreed goes in a plan. A shipped plan's lasting rules move into Design Rules, since plans are frozen.
- Code Layout, Data Model, API, and Configuration list only what is shipped, added in the change that ships it.
- How to run or work on one part (setup, commands) goes in that part's README. -->

# 1. Tech Stack

<!-- Table: Layer, Choice, Version. Cite the PRD constraint (Constraints n) or decision (Qn) behind each choice. Versions as major or minimum only ("React 19", "FastAPI 0.165+", "Not pinned"). -->

# 2. Code Layout

<!-- Tree of the shipped folders, two levels deep, a short comment each. Name a file only when another section refers to it. -->

# 3. System Overview

<!-- A Mermaid diagram of the parts and data flow, one line naming the flow direction, then one bullet per part with its role. Parts only: modules go in Components, step order in Main Flows. -->

# 4. Components

<!-- Table: Part, Module, Role, Interface (what other modules call, e.g. "embed_documents(texts), embed_query(text)"). One row per module; mark "Fake in tests" and "Test seam". Its rules go in Design Rules. -->

# 5. Main Flows

<!-- One subsection per core flow: a Mermaid flowchart or sequence diagram (participants from System Overview, failure branches included), then a "Covers" line with requirement IDs. Step order only; rules go in Design Rules. -->

# 6. Design Rules

<!-- Rules that outlive any plan: algorithms, job handling, prompt contracts, parsing, thresholds. One subsection per Components module that has rules; numbered rules, or a table where items share fields. Name values by their Configuration setting. Update in the change that alters the behavior. -->

# 7. Data Model

<!-- Where data lives, a Mermaid ER diagram of the shipped tables, then a table: Table, Purpose, and the key columns, constraints, and indexes the design depends on. Migrations are the exact source; this is the map. -->

# 8. API

<!-- Every shipped endpoint; the error format with the status code per error kind; for each streaming endpoint, its events in order with payloads and error codes. -->

# 9. Security

<!-- Numbered rules by topic (sign-in, sessions, request forgery, authorization and what a denied request returns, file links, uploads, secrets), each naming the requirement it serves. -->

# 10. Limits and Quotas

<!-- Every enforced limit (per-user, provider quota, resource cap). Table: Limit, Where enforced (a Components module), Over the limit (what the user or job gets, with status or error code). Targets come from NFRs, values from Configuration. -->

# 11. Configuration

<!-- Every setting read at start. Table: Setting, Default, Effect. Related settings share a row ("MAX_UPLOAD_MB / MAX_FILES_PER_UPLOAD"). Credentials: no default, never a value. Say when a change needs more than a restart (migration, re-processing). -->

# 12. Deployment

<!-- Table: Environment, one column per part, Access. Then numbered rules every environment follows (routing, secrets, migrations, limits in front of the server), then the release steps. Hosts are named in Tech Stack; this says how they are arranged. -->

# 13. Failure Modes

<!-- One row per host, provider, and resource cap that can fail. Table: Situation, Behavior (what the user sees and the system does), Recovery (automatic, or the manual step). -->

# 14. Observability

<!-- Table, one row per signal (logs, errors, timings, cost, quality): Signal, What is recorded, Where, Serves (requirement IDs). Then what is never recorded, and the alerts. -->

# 15. Testing

<!-- One line on what a good test checks (what a user or client observes, not internals). Table of test seams: Seam (where tests call the system), Runs against (real services and fakes), Covers (behaviors with requirement IDs). Then what isn't tested automatically and why, and the CI checks. -->

# 16. Decisions

<!-- Decided rows from Open Decisions in PROJECT.md, keeping their Qn. Table: ID, Decision, Choice, Reason, Date. Update Tech Stack in the same change. "None yet." while empty. -->

None yet.

# 17. Risks

<!-- Table: Risk, Impact, Mitigation. Remove a risk once it can no longer happen. -->
