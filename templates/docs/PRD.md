# <Product Name>: Product Requirements Document

<!-- Why the project exists, what this release must do, and its main flows. How it is built: ARCHITECTURE.md; build order: PHASES.md; status and open decisions: PROJECT.md.
- IDs: goals G-n, functional requirements FR-n, non-functional requirements NFR-n, numbered in order. A removed item keeps its row: "Removed in <version>: <reason>".
- Refer only to earlier sections; other docs refer here by ID.
- Tables for items with IDs or several fields, numbered lists for short items, prose only in Summary and Problem.
- Wording fixes don't bump the version. -->

# 1. Overview

<!-- Why the project exists: the summary, problem, solution, users, scenarios, goals, and non-goals. -->

## 1.1 Summary

<!-- One short paragraph: what the product is, who it is for, and its main value. Understandable on its own. -->

## 1.2 Problem

<!-- Who has the problem, how they cope today, and what it costs them: one opening line, a few bullets on why current tools fail, one closing line on the result. The problem, not the solution. -->

## 1.3 Solution

<!-- One short paragraph per role from Users: what they do, what the app gives back, and what it does when it can't help. Behavior only. -->

## 1.4 Users

<!-- Table: Role, Who, Can (what only this role can do). One row per role, including roles that only set up or run the app (e.g. operator). -->

## 1.5 Scenarios

<!-- Numbered short stories: role, situation, action, result. Main uses of this release, plus at least one where the app can't help. -->

## 1.6 Goals

<!-- Table: ID (G-n), Goal. One user-side outcome each; no numbers or targets. -->

## 1.7 Non-goals

<!-- Bullets after "Never planned:": what will never be built though someone might expect it, with a short reason or alternative where useful. Postponed work goes in Out of Scope. -->

# 2. Project Scope

<!-- This release's boundary: what is in, postponed, fixed, and assumed. -->

## 2.1 In Scope

<!-- Numbered: users, content types and limits, scale, platforms. Features go in Functional Requirements. -->

## 2.2 Out of Scope

<!-- Numbered, after "Deferred to a later release:", including features cut from this release. Never-built items go in Non-goals. -->

## 2.3 Constraints

<!-- Numbered "Topic: condition" (cost, models, infrastructure, stack, people, time). -->

## 2.4 Assumptions

<!-- Numbered beliefs not yet verified, each ending "If wrong:" and what changes. -->

# 3. Project Requirements

<!-- What the system must do and how well, for this release only; each item observable and testable. -->

## 3.1 Functional Requirements

<!-- Table: ID (FR-n), Section (feature area), Requirement. Rules that span features (who sees what, what counts as a duplicate) get their own section, e.g. Access. Keep a section's rows together. -->

## 3.2 Non-functional Requirements

<!-- Table: ID (NFR-n), Section (quality area, e.g. Performance, Privacy), Requirement. -->

## 3.3 Goal Coverage

<!-- One intro line, then a table: Goal (ID and short name), Met when (plain words, no numbers), Requirements (IDs). Every goal has at least one requirement. -->

# 4. Main Flows

<!-- One subsection per core flow: a Mermaid flowchart or sequence diagram (participants are the app's parts, failure branches included), then a "Covers" line with requirement IDs. Step order only. -->

# 5. Glossary

<!-- Table: Term, Meaning (one plain sentence). Add terms a newcomer might not know. -->

# 6. Revision History

<!-- One row per version, oldest first: Version, Date, Change, Affects (IDs or sections), Reason. -->

| Version | Date         | Change        | Affects | Reason |
| ------- | ------------ | ------------- | ------- | ------ |
| 1.0     | <YYYY-MM-DD> | Initial plan. | All     | —      |
