---
name: devloop-plan-milestone
description: Use this skill when the user wants to plan or start a milestone, cut a feature into issues, or add to or re-plan the current milestone. Also use it when the last milestone has been reviewed and the next one is only a line in the master plan.
---

# Plan a milestone

From one line of the master plan to a GitHub milestone with its issues. A milestone is
one outcome the user can try and judge.

## Where we are

roadmap → **[milestone]** → issue → work → review

## Read first

- The master plan: this milestone, the goal it serves, and what comes after it.
- The architecture note, above all its assumptions, and the ADR index.
- The report of the last milestone, if there is one.

If the milestone is not in the master plan, stop and go back to `devloop-plan-roadmap`.

## Steps

Use `devloop-discuss` for every choice below.

1. **What it is for.**
   - The goal, in one or two sentences.
   - The demo script: what to open, what to do, what should be seen.
   - What to evaluate: the questions that trying it should answer. Prefer ones only a
     person can judge ("does the pause feel natural?"); tests answer the others.

   ■ STOP: the user agrees.

2. **The design, only as deep as cutting issues needs.** Which parts it touches, the
   interfaces between them, what it assumes. Compare that with the assumptions in the
   architecture note. Use `devloop-run-spike` where the answer is not known and
   `devloop-write-adr` where a decision is costly to change. What will still be true
   after this milestone goes into the design docs, not only into the issues.

   ■ STOP: the user agrees.

3. **Cut it into issues.**
   - **A thin slice first:** the smallest piece that runs from end to end and can be
     seen. Then widen it, one issue at a time. Do not build layer by layer and join
     them at the end: whether they fit would be known last.
   - Setting up a repo or CI may come before the first slice.
   - Each issue leaves the product working, and is small enough for the user to review
     its tests in one sitting and its code in another.
   - Write each from [the issue template](assets/issue.md): its outcome, what it
     contributes, what it depends on. No more: `devloop-plan-issue` plans it in full
     just before its work, with what the earlier issues have taught.

   Then check the cut with a table, and show it to the user:

   | Goal item, demo step or question | Issues |
   |---|---|
   | <each one from step 1> | <at least one> |

   ■ STOP: the user agrees on the list. Nothing is created on GitHub before this.

4. **Create the GitHub milestone** from [the template](assets/milestone.md), and its
   issues in order. Mark the milestone as current in the master plan. Give the user
   the links.

## Done when

The milestone and its issues are on GitHub, every line of the table has an issue, and
every issue is in the table or is setup.

## Go back when

- The design breaks an assumption of the architecture: stop, and settle it in
  `devloop-plan-roadmap`, step 2.
- It is too big for one demo, or holds two outcomes: split it in the master plan.
- Later, an issue shows that the cut or the design is wrong: come back here for what
  changes, and update the milestone and its issues.
