# <NNN>: <Plan name>

**Status:** draft  
**PRD:** <version> (tag `<app>/prd-v<version>`)  
**Requirements:** <IDs, e.g. FR-9 to FR-11, NFR-4>  
**Phases:** <e.g. P2 to P5> in PHASES.md  
**Started:** —  
**Finished:** —

<!-- One increment: why now, the starting state, and when it is done. Its phases are in PHASES.md; refer to other docs by ID, never restating them. Status: draft, active, done, dropped; once done or dropped, only Outcome changes. File: plans/<NNN>-<short-name>.md. -->

# 1. Goal

<!-- One or two sentences on what the user can do when done, then "Done when:", an end-to-end check as steps joined by arrows ("sign in → upload a PDF → ask a question → a cited answer appears"). -->

# 2. Before starting

<!-- Starting state, what must exist first (accounts, keys, access), and blocking Qn with the phase each is needed before. -->

# 3. Implementation

<!-- A checklist the developer tracks progress in. Group items under numbered subsections (3.1, 3.2, …), one `- [ ]` per task; tick `- [x]` once it is done and verified. Each item names the files, APIs, and settings it touches; sub-bullets give detail. Finish with a Verification subsection. When the plan changes or a bug turns up, append new `- [ ]` items to the relevant subsection instead of rewriting done items. May repeat other docs, not kept in sync. -->

## 3.1 <Group>

- [ ] <Task>

## 3.2 Verification

- [ ] <Check>

# 4. Developer steps

<!-- Steps only the developer can do by hand, in order, each with its exact settings: creating accounts or services, setting environment variables, merging, branch protection, and checks run on the live system. Put each in its own numbered subsection (4.1, 4.2, …) as `- [ ]` items, ticked when done, and say where it falls relative to Implementation. "None." if there are none. -->

None.

# 5. Outcome

<!-- At close: what shipped, differences from the plan and why, measurements, follow-ups moved to PROJECT.md. "Not finished." until then. -->

Not finished.
