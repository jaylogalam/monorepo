# <Product Name>: Product Requirements Document

<!-- A PRD says why the project exists and what it must do: the
     agreed plan for a release. ARCHITECTURE.md says how it is built;
     PROJECT.md tracks progress, open decisions, and risks; plans/
     holds one implementation plan per increment.

     Conventions:
     - IDs: goals G-n, functional requirements FR-n, non-functional
       requirements NFR-n. Number in order. After version 1.0, never
       renumber or reuse an ID; a removed item keeps its row, reading
       "Removed in <version>: <reason>".
     - Only refer to earlier sections, never later ones. Other docs
       refer to this one by ID.
     - Tables for items with IDs or several fields; numbered lists for
       short items; prose only in the Summary and Problem.
     - Anything undecided reads "Not decided yet" or "not set yet" and
       gets a row in Open Decisions in PROJECT.md.
     - Changing a goal, scope item, requirement, or term bumps the
       version (major: new release; minor: anything else) and adds a
       Revision History row. Wording fixes don't. -->

# 1. Project Overview

<!-- Why the project exists and what it must achieve. Start with the
     header fields: product name, document version, the release this
     document covers (e.g. MVP), and the date. -->

**Product Name:** <Product Name>  
**Version:** 1.0  
**Release:** MVP  
**Date:** <Month D, YYYY>

## 1.1 Summary

<!-- One short paragraph: what the product is, who it is for, and the
     main value it delivers. A reader should understand the project
     from this alone. -->

## 1.2 Problem

<!-- Who has the problem, how they cope today, and what it costs
     them. One opening line, a few bullets on why current tools fail,
     and one closing line on the result. Describe the problem, not
     the solution. -->

## 1.3 Scenarios

<!-- Numbered short stories: the situation, what the user does, and
     what they get. Cover the main uses of this release only, and
     include at least one case where the app can't help. -->

## 1.4 Goals

<!-- Table: ID (G-n) and goal. One outcome per goal, from the user's
     point of view. Numbers and targets belong in the requirements;
     Goal Coverage links each goal to them. -->

## 1.5 Non-goals

<!-- Things the project will never build, even though someone might
     expect them, after the line "Never planned:". Bullets; add a
     short reason or alternative where it helps. Work that is only
     postponed goes in Out of Scope. -->

# 2. Project Scope

<!-- The boundary of this release: what is in, what is postponed,
     the fixed conditions, and what is assumed true. -->

## 2.1 In Scope

<!-- Numbered list of what this release covers: users, content types
     and limits, scale, and platforms. Features themselves are listed
     as functional requirements. -->

## 2.2 Out of Scope

<!-- Numbered list of things postponed to a later release, after the
     line "Deferred to a later release:". Include features cut from
     this release. Things that will never be built go in Non-goals. -->

## 2.3 Constraints

<!-- Numbered list of fixed conditions the project must work within,
     each written as "Topic: condition" (cost, models, infrastructure,
     stack, people and time). Write "not set yet" for unknowns. -->

## 2.4 Assumptions

<!-- Numbered list of things believed true but not verified. Each one
     ends with "If wrong:" and what changes in the plan. -->

# 3. Project Requirements

<!-- What the system must do (functional) and how well (non-
     functional), for this release only. Each requirement has an ID,
     can be observed or measured, and can be tested. Describe
     behavior, not implementation. -->

## 3.1 Functional Requirements

<!-- One table: ID (FR-n), Section (feature area, e.g. Documents,
     Search), and Requirement. One behavior per row, written as what
     the user can do or what the app does. Keep rows of the same
     section together. -->

## 3.2 Non-functional Requirements

<!-- One table: ID (NFR-n), Section (quality area, e.g. Performance,
     Privacy, Cost), and Requirement. Give a measurable target where
     possible; mark guesses "(estimate)" and unknowns "to be set". -->

## 3.3 Goal Coverage

<!-- Links each goal to the requirements that prove it. One intro
     line, then a table: Goal (ID and short name), Met when (plain
     words, no numbers, so targets live only in the requirements), and
     Requirements (IDs). Every goal needs at least one requirement. -->

# 4. Glossary

<!-- Terms that have a specific meaning in the project docs. Table:
     Term and Meaning, one plain-language sentence each. Add a term
     when a reader new to the project might not know it. -->

# 5. Revision History

<!-- One row per version, oldest first: what changed, the IDs or
     sections it affects, and why. The exact text of each version is
     the git tag `<app>/prd-v<version>`, made after the commit that
     bumps the version. -->

| Version | Date         | Change        | Affects | Reason |
| ------- | ------------ | ------------- | ------- | ------ |
| 1.0     | <YYYY-MM-DD> | Initial plan. | All     | —      |
