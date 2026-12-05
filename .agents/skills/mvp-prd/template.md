# <Product Name>: Product Requirements Document

<!-- A PRD says why the project exists, what it must do, and what it
     is built with. It is the basis for implementation plans and
     phases. Keep every section short; detail goes in later docs.

     Conventions:
     - IDs: goals G-n, functional requirements FR-n, non-functional
       requirements NFR-n, open decisions Qn. Number in order, no gaps.
     - Only refer to earlier sections, never later ones.
     - Tables for items with IDs or several fields; numbered lists for
       short items; prose only in the Summary and Problem.
     - Anything undecided reads "Not decided yet" or "not set yet" and
       gets a row in Open Decisions. -->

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

# 4. System Architecture

<!-- How the system is built: the tools, the parts and how they
     connect, and the order of steps in the core flows. -->

## 4.1 Tech Stack

<!-- Table: layer, choice, and version. Add a reason only for a
     non-obvious choice. Write "Not decided yet" for open choices. -->

## 4.2 System Overview

<!-- A Mermaid diagram of the system's parts and the direction of
     data flow, then one line naming the direction and one bullet per
     part with its role. Parts only; step order goes in Main Flows. -->

## 4.3 Main Flows

<!-- One subsection per core flow, each with a Mermaid flowchart
     (failure branches included) and one line naming the requirements
     it covers. Order of steps only; detail goes in later design
     docs. -->

# 5. Open Decisions

<!-- Choices not made yet. Table: ID (Qn), Decision, Options, and
     Blocks (the work, milestone, or other decision waiting on it).
     Decide each before the work it blocks starts, then write the
     answer into the section it belongs to and remove the row. -->

# 6. Risks

<!-- What could make the project fail or miss its goals. Table: Risk,
     Impact (what happens if it occurs), and Mitigation (how to make
     it less likely or less harmful). Name the requirement or
     decision a mitigation relies on. -->

# 7. Glossary

<!-- Terms that have a specific meaning in this document. Table: Term
     and Meaning, one plain-language sentence each. Add a term when
     a reader new to the project might not know it. -->
