---
name: devloop-plan-roadmap
description: Use this skill when the user wants to set or change a project's goals, its high-level architecture, or the order of its milestones, when starting a new project, or when asking "what should we build first?" or "what comes next?" beyond the current milestone. Also use it when a milestone review changes the plan.
---

# Plan the roadmap

From what the product is to what is built first, in three parts. Each rests on the
one before, so each is settled before the next begins.

## Where we are

**[roadmap → architecture → master plan]** → milestone → issue → work → review

## Read first

- The product docs: what it is, and for whom.
- The project's decisions and ADR index (`.agents/process.md` says where).
- When changing an existing plan: the master plan, the architecture note and the last
  milestone report.

If there are no product docs, or they leave open what the product is for, stop and use
`devloop-discuss` for that first.

## Steps

Use `devloop-discuss` for every choice below. When the plan already exists, go only
through the parts that change, and say what stays.

1. **The roadmap: goals in order.** Each goal says what a user of the product can do or
   feel once it is reached, with a "done when" that someone can check. Order them by
   what teaches or gives the most, soonest. Write them in the master plan file, from
   [the template](assets/master-plan.md).

   ■ STOP: the user agrees on the goals and their order.

2. **The architecture, only as deep as cutting milestones needs.** Follow
   [architecture.md](references/architecture.md) and write the architecture note from
   [the template](assets/architecture.md). Where the answer is not known, use
   `devloop-run-spike`; for a decision that is costly to change, `devloop-write-adr`.

   ■ STOP: the user agrees on the architecture note.

3. **The master plan: milestones in order.** Each milestone is one outcome the user can
   see, try and judge. Put early the ones that test the riskiest assumption.
   - The next milestone: its goal, its outcome, what trying it should tell us.
   - Every later one: a single line with its outcome and what it depends on. They will
     change; detail written now is likely to be thrown away.

   Issues come later, with `devloop-plan-milestone`.

   ■ STOP: the user agrees on the master plan.

## Done when

Every goal is served by a milestone, every milestone serves a goal, and the user has
agreed on all three parts.

## Go back when

- A goal has no milestone, or a milestone serves no goal: fix the roadmap first.
- The architecture shows a goal costs far more than it seemed: take it back to the
  goals and their order.
