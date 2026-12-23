---
name: devloop-plan-issue
description: Use this skill when an issue is about to be worked on and is not planned yet, when the user reports a bug to fix, or when they want to design, detail or test-plan one piece of work. Also use it when work on an issue has stopped because its design or test plan is wrong.
---

# Plan an issue

From one line to an issue that a fresh session can build from without asking. The
user decides what will be true and how it will be proven before any code exists.

## Where we are

roadmap → milestone → **[issue]** → work → review

## Read first

- The issue, and its milestone: goal, demo script, questions.
- The ADR index, and each ADR that governs what this touches.
- The architecture note's assumptions.
- The code it will touch, and the tests there.

If there is no issue yet (a bug, a small request), agree with the user on its outcome
and which milestone it belongs to, if any. It is created in step 4.

## Steps

Use `devloop-discuss` for every choice below.

1. **Say what will change.** The outcome as someone using it sees it, and what must
   not break. Search for every place the concept lives, not only the file you were
   pointed at. If one rule lives in several places, say so.

2. **Design it.** The interface: what callers see, what goes in and out, how it fails.
   Options where there is a real choice. What it assumes. Use `devloop-run-spike` where
   the interface is not certain: the tests will be written against it, all at once.
   Use `devloop-write-adr` where a decision is costly to change.

   **Preparation.** If the change would need the same edit in several places, plan a
   refactor first that leaves the behavior as it is. A small one is its own commit in
   this issue; a large one is its own issue, before this one.

   ■ STOP: the user agrees on the design.

3. **Say how it will be proven.** Write "Done when", each item with how it is checked:
   a command, a test, a look, a review. For work that changes behavior in code, the test
   plan is the heart of it: follow [test-plan.md](references/test-plan.md).

   ■ STOP: the user agrees on "Done when" and the test plan.

4. **Write it into the issue** from [the template](assets/issue-plan.md), replacing the
   "Not planned yet" line. The issue says everything itself: no "as discussed", no link
   that must be opened to understand it. Then read it as a session that has seen nothing
   else: could you build it? Fill what is missing.

## Kinds of issue

The skeleton is the same for all: an outcome, a design as deep as needed, "Done when".

- **A bug:** find the cause before planning the fix. The first line of the test plan is
  a test that fails now with the symptom that was reported, named after the correct
  behavior. Look for the same cause elsewhere and tell the user.
- **Setup, docs, content:** no test plan; "Done when" carries the checks.
- **Anything else:** the plan decides how it is done and checked. These kinds are
  examples, not a closed list.

## Done when

The user has agreed on the design and the proof, and the issue alone is enough to build
from.

## Go back when

- It is too big for the user to review its tests in one sitting: split it.
- It does not fit the milestone's design: go back to `devloop-plan-milestone`.
- It would break an accepted ADR or an assumption of the architecture: stop and take it
  to the user.
