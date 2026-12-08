# <Product Name>: Architecture

<!-- How the system is built for the current PRD version: the tools,
     the parts and how they connect, the core flows, and the technical
     decisions behind them. Requirements (FR-n, NFR-n) and constraints
     live in PRD.md; open decisions (Qn) in PROJECT.md.

     Conventions:
     - Overview, Main Flows, Deployment, and Observability show the
       agreed design. Data Model and API list only what is shipped; a
       plan adds to them in the change that ships it.
     - Design not yet agreed goes in a plan, not here.
     - How to run or work on one part (commands, folder layout,
       environment variables) goes in that part's README. -->

# 1. Tech Stack

<!-- Table: layer, choice, and version. A choice fixed by a PRD
     constraint names it; a decided choice names its decision (Qn) in
     Decisions. Open layers read "Not decided yet (Qn)". Versions as
     major or minimum only ("React 19", "FastAPI 0.165+", "Not
     pinned"). -->

# 2. System Overview

<!-- A Mermaid diagram of the system's parts and the direction of
     data flow, then one line naming the direction and one bullet per
     part with its role. Parts only; step order goes in Main Flows. -->

# 3. Main Flows

<!-- One subsection per core flow, each with a Mermaid flowchart
     (failure branches included) and one line naming the requirements
     it covers. Order of steps only; detail goes in plans. -->

# 4. Data Model

<!-- Where data lives and the tables that are shipped: one row per
     table with its purpose and key columns. Migrations are the exact
     source; this is the map. -->

# 5. API

<!-- The contract between the clients and the server: every shipped
     endpoint and the error format. Add a row in the change that ships
     the endpoint. -->

# 6. Deployment

<!-- Where each part runs and how a release goes out. A table of
     environments (dev, production, …) with one column per part and
     how access is controlled; then numbered rules every environment
     follows (routing between parts, secrets, migrations, limits in
     front of the server); then the release steps. Hosts are named in
     Tech Stack; this section says how they are arranged. Undecided
     cells read "Not decided yet (Qn)". -->

# 7. Observability

<!-- What the running system records and where. A table with one row
     per signal (logs, errors, timings, cost, quality): what is
     recorded, where it goes, and the requirements it serves. Then
     what must never be recorded, and the alerts. Tools are named in
     Tech Stack. Undecided cells read "Not decided yet (Qn)". -->

# 8. Decisions

<!-- Technical decisions taken from Open Decisions in PROJECT.md. The
     row keeps its Qn, so plans and commits that mention it still
     resolve. Table: ID, Decision, Choice, Reason, and Date. The Tech
     Stack row is updated in the same change. "None yet." while
     empty. -->

None yet.
