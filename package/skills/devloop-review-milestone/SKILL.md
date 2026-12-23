---
name: devloop-review-milestone
description: Use this skill when the issues of a milestone are done, or when the user wants to demo, try, review, accept, extend or close a milestone, or to look back at what went wrong and what to learn from it.
---

# Review a milestone

The user tries what was built, understands how it now works as a whole, and decides
where to go next.

## Where we are

roadmap → milestone → issue → work → **[review]** → next milestone, or a new roadmap

## Read first

- The GitHub milestone: goal, demo script, what to evaluate.
- Its issues with their comments, above all every time the work went back, and the reports
  in their pull requests.
- The open issues that record shortcuts.
- The master plan, and the architecture note's assumptions.

If an issue of the milestone is still open, show it to the user: finish it, or move it
out with their OK, before going on.

## Steps

1. **Prepare the demo.** Run every step of the script yourself on the merged code, from a
   clean start. A step that fails becomes an issue of this milestone, and the review waits.

2. **The user tries it.** Give them how to start, the script and the questions, and nothing
   about how good it is or how it was built: their impression comes first.

   ■ STOP: the user tries it and answers the questions in their own words.

3. **Write the report** from [the template](assets/report.md), where the project keeps its
   milestone reports. The user's answers go in as they gave them, ahead of yours. Where
   the two differ, say so.

4. **Turn lessons into changes.** Follow [lessons.md](references/lessons.md), then use
   `devloop-discuss` for the few worth acting on.

   ■ STOP: the user picks the lessons, and what each becomes.

5. **Decide what comes next.** Propose one, with its reason:
   - **accept:** the goal is reached;
   - **extend:** it is nearly there; name the issues to add to this milestone;
   - **pivot:** what was learned changes the goals, the architecture or the order.

   ■ STOP: the user decides.

6. **Carry it out.** Create the issues that were agreed, and update the master plan and
   the assumptions. On accept, close the GitHub milestone and go on with
   `devloop-plan-milestone`. On extend, the milestone stays open and is reviewed again. On
   pivot, close it with what it reached and go to `devloop-plan-roadmap`.

## Done when

The user has decided, the report is written, and the master plan says what is next.

## Go back when

- The user cannot tell from the demo whether the goal was reached: the goal or the script
  was not clear. Settle that first, then try again.
- An assumption of the architecture turned out false: it is settled in
  `devloop-plan-roadmap`, whatever else is decided.
