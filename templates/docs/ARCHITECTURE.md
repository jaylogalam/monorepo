# <Product Name>: Architecture

<!-- An overview of how the system is built for the current PRD version. Requirements and main flows are in PRD.md, build order in PHASES.md, open decisions (Qn) and status in PROJECT.md.
- Overview only: choices, parts, limits, environments, failures, and risks. Modules, endpoints, tables, settings, and code layout come later, in the detailed docs.
- How to run or work on one part (setup, commands) goes in that part's README. -->

# 1. Decisions

<!-- Decided rows from Open Decisions in PROJECT.md, keeping their Qn. Table: ID, Decision, Choice, Reason, Date. Update Tech Stack in the same change. "None yet." while empty. -->

None yet.

# 2. Tech Stack

<!-- Table: Layer, Choice. Cite the PRD constraint (Constraints n) or decision (Qn) behind each choice. Versions live in each part's package files, not here. -->

# 3. System Overview

<!-- A Mermaid diagram of the parts and data flow, one line naming the flow direction, then one bullet per part with its role. Parts only; step order is in PRD.md Main Flows. -->

# 4. Limits and Quotas

<!-- Every enforced limit (per-user, provider quota, resource cap). Table: Limit (with its value), Over the limit (what the user or job gets). Targets come from NFRs. -->

# 5. Deployment

<!-- Table: Environment, one column per part, Access. Then numbered rules every environment follows (branches, migrations, origins, secrets), then the release steps. -->

# 6. Failure Modes

<!-- One row per host, provider, and resource cap that can fail. Table: Situation, Behavior (what the user sees and the system does), Recovery (automatic, or the manual step). -->

# 7. Observability

<!-- Table, one row per signal (logs, timings, usage, quality): Signal, What is recorded, Where, Serves (requirement IDs). Then what is never recorded, and the alerts. -->

# 8. Risks

<!-- Table: Risk, Impact, Mitigation. Remove a risk once it can no longer happen. -->
