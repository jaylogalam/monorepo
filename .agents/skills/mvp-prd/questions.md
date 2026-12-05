# Interview Rounds

Ask the rounds in order, one `ask` form per round. Each question lists the PRD section it feeds. Skip what the idea already answers. Preselect your recommendation, and offer "Not sure yet" where a choice can be postponed.

**Every question is a choice.** Where a bank question below says "free text", write 3 to 5 likely answers for this idea as checkboxes or radios instead; the form's automatic "Other" field covers anything you missed.

## Round 1: Problem and users

Feeds 1.1 Summary, 1.2 Problem, 1.3 Scenarios, 2.1 In Scope.

1. **Who is the first user?** Just you; a specific group (name it); the public. Who pays, if anyone? (Summary, In Scope)
2. **What do they do today without the app?** Checkboxes of the likely current workarounds for this idea (spreadsheet, paper notes, an existing app, nothing). (Problem)
3. **What does that cost them?** Checkboxes, written for this idea: time, money, mistakes, missed information, stress; one checkbox group, no separate text field. (Problem)
4. **Describe two or three moments when they would open the app.** Offer 4 to 6 candidate moments as checkboxes, each written as one line: situation, action, result. Preselect the 2 or 3 core ones. (Scenarios)
5. **What should happen when the app can't help?** Offer likely cases for this idea (no data yet, unsupported input, no result). (Scenarios, Functional Requirements)

## Round 2: Goals

Feeds 1.4 Goals and 3.3 Goal Coverage.

1. **What does the MVP have to prove?** Offer 3 to 5 candidate outcomes, phrased from the user's point of view; the user picks and edits. (Goals)
2. **What must never happen?** For example, wrong data shown as correct, data lost, data seen by others, surprise costs. Each one picked becomes a goal or an NFR. (Goals, Non-functional Requirements)
3. **How will you know it worked?** Radios of concrete measures for this idea (for example "I use it every day for 2 weeks", "10 test users finish the core task"), plus "Not sure yet". Feeds NFR targets, not goals. (Non-functional Requirements)

## Round 3: Scope

Feeds 1.5 Non-goals, 2.1 In Scope, 2.2 Out of Scope, 3.1 Functional Requirements.

1. **Features.** A checkbox list of candidate features derived from the idea and rounds 1 and 2. Preselect the smallest set that delivers the round 2 goals. Unchecked features move to Out of Scope, unless the user marks them "never". (Functional Requirements, Out of Scope)
2. **Users and accounts in this release.** One user without accounts; accounts for many users; teams or roles. If accounts come later, ask whether the design must not block them. (In Scope, Out of Scope)
3. **Platforms.** Web app for desktop and phone browsers; desktop-only web; native mobile; desktop app. (In Scope, Usability NFR)
4. **Data and limits.** The kinds of data or files the app takes, their size limits, and how much there is at launch (items, users, requests). (In Scope, Scalability NFR, Assumptions)
5. **Never planned.** A checkbox list of things someone might expect from this kind of app (for example sharing, payments, offline mode, an admin panel, integrations). Checked items become Non-goals; the rest stay open for later. (Non-goals)

## Round 4: Feature details

Feeds 3.1 Functional Requirements and 4.3 Main Flows. Ask once per chosen feature that has open behavior, in batches of up to 5 questions per form.

1. **What exactly can the user do?** Create, view, edit, delete, search, export: offer only the actions that fit. (Functional Requirements)
2. **What is rejected or can fail, and what does the user see then?** Bad input, limits, failed processing, a third-party service down. (Functional Requirements, Main Flows)
3. **What state does the user see while it works?** For long tasks only: processing, ready, failed with a reason, retry. (Functional Requirements, Reliability NFR)
4. **What happens to related data on delete?** Removed everywhere; kept; archived. (Functional Requirements)

## Round 5: Constraints and quality

Feeds 2.3 Constraints, 2.4 Assumptions, 3.2 Non-functional Requirements.

1. **Budget.** Monthly running cost limit in USD, or "Not sure yet". (Constraints, Cost NFR)
2. **People and time.** Who builds it (solo, team size) and the target date, or "Not sure yet". (Constraints)
3. **Speed and scale targets.** Propose concrete numbers for the core actions (for example "results within 2 s for 1,000 items"); the user accepts or edits. (Performance and Scalability NFRs)
4. **Privacy and data.** Who may see the data; whether data may go to third-party services (AI APIs, analytics); any law or policy to follow (for example GDPR, HIPAA). (Constraints, Privacy and Security NFRs, Assumptions)
5. **What are you least sure about?** Checkboxes of assumptions this idea depends on (user behavior, data quality, a third party's limits, effort to build). Each becomes an assumption with "If wrong:". (Assumptions)

## Round 6: Tech and risks

Feeds 2.3 Constraints, 4.1 Tech Stack, 4.2 System Overview, 5 Open Decisions, 6 Risks.

Before asking, read the `tech-stack` skill (the user's global technology history and ranking rules) and `README.md` (Apps, Packages, Templates), so you can offer what the user knows and what the repo already has: the shared `@workspace/ui` package and the starters in `templates/`. Tell the user which ones fit.

1. **Tech choices.** One `<select>` or radio group per layer the app needs (for example frontend, routing, state and data fetching, UI, backend, database and ORM, file storage, auth, hosting, AI providers); split them across forms of up to 5. Rank the options with the `tech-stack` rules, which check fit with the requirements from rounds 3 to 5 and with the other layers. Preselect the top one, and give each option a short reason ("your default", "needed for X"). Anything left open becomes a "Not decided yet" Tech Stack row and an Open Decisions row. (Tech Stack, Constraints, Open Decisions)
2. **Must-use or must-avoid services.** Checkboxes of services that plausibly fit this idea (taken from the tech-stack skill and the repo), each marked "must use" or "must avoid" by two radios, or a single "No fixed services" option. (Constraints)
3. **What would make this project fail?** Offer risks that fit the idea (the core feature not working well enough, third-party cost or outages, data leaks, low use); the form's "Other" field takes extras. (Risks)
