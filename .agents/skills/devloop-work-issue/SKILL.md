---
name: devloop-work-issue
description: Use this skill when the user asks to build, implement, fix, continue or finish an issue, or says something like "do issue 12", "go on" or "fix this failing test" while an issue is in progress. The issue must be planned first; if it is not, this skill says so and hands over to devloop-plan-issue.
---

# Work an issue

From a planned issue to a merged pull request. The user reviews the tests before there
is code, and understands the code before it is committed.

## Where we are

roadmap → milestone → issue → **[work]** → review

## Read first

- The issue. Everything needed to build is in it.
- The ADRs it names, and `.agents/process.md`.
- **When continuing:** the branch, its commits, the pull request and the issue's comments
  show which step was reached. Go on from there.

If the issue says "Not planned yet", or you would have to guess to build it, stop and use
`devloop-plan-issue`.

## Steps

An issue without a test plan skips steps 2 and 3: do the work, then go to 4.

### 0. Start

Make a branch for the issue. Run the verify command and keep the result: later failures
are compared with it. If it is already red, tell the user before going on.

### 1. Preparation, if the issue plans it

Do the refactor, or write the tests that record today's behavior. Existing tests stay as
they are, and verify is as green as before.

■ STOP: the user reviews. Then commit; the message says that behavior does not change.

### 2. The tests

Write the whole test plan as tests, following
[writing-tests.md](references/writing-tests.md), with only the stubs needed for them to
run. Change the existing tests that the plan lists, and no others. Run them: each new test
must fail on its own assertion, not on an import, a typo or its setup.

Show the user the tests in the order of the plan, and how each one fails.

■ STOP: the user reviews the tests. Then commit with this trailer, push, and open a draft
pull request that says `Closes #<issue>`:

```
Devloop-Phase: test-red
```

From here the tests are frozen.

### 3. The code

1. **Green, one test at a time**, in the order of the plan. Write the least code that
   passes the test and fits the design. Add nothing the tests do not ask for.
2. **Refactor** once all are green: structure only. Do not skip this step; look at the
   code with [simple.md](references/simple.md).
3. **Prove each new test.** Break the one behavior it names, see it fail, and restore the
   code. A test that stays green proves nothing: go back. At the end, check that the code is
   exactly as it was before the first break.

### 4. The gate

Run all of [qa-gate.md](references/qa-gate.md) yourself. Fix what fails, or go back.

### 5. The report

Write it from [the template](assets/report.md). It explains first and proves second: the
user should understand the change before judging it.

■ STOP: the user reviews the report and the code. Answer every question; change what they
ask for and run the gate again. Then commit, push, and put the report in the pull request.

### 6. Merge

When the user has agreed and CI is green, merge with a merge commit: a squash would lose
the test commit. Check that the issue is closed and tell the user what comes next.

## Done when

The pull request is merged, the issue is closed, and the docs and ADRs say what is now
true.

## Go back when

- A frozen test is wrong or missing, or the design does not hold.
- Rule 4 applies: a broken assumption, a new dependency, a shortcut, a third failed
  approach.

Then:

1. Stop. Leave the branch clean, with nothing half done.
2. Write on the issue what you saw, the cause as far as it is known, two or three options
   with their costs, and your recommendation.
3. ■ STOP: the user decides which step was wrong. Fix that one first, in
   `devloop-plan-issue` or further back, then come forward again.
4. If tests change, they change in a new test commit, reviewed like the first, with:

```
Devloop-Phase: test-red
Devloop-Go-Back: <link to the comment on the issue>
```
