# Why `devloop-plan-issue` works this way

The skill: [SKILL.md](../../package/skills/devloop-plan-issue/SKILL.md).

## The issue says everything itself

- **Why:** the session that builds it may not be the one that planned it. Whatever is only in the
  chat is guessed again, differently.
- **Rejected:** a short issue with links to notes.
- **How sure:** judgment.

## The user approves the proof before the code

- **Why:** the test plan is the design in terms the user can judge without reading code: in this
  case, this must happen. A misunderstanding found here costs a line; found in the code, it costs
  the code.
- **Rejected:** showing the user only the finished tests. By then it is about code.
- **How sure:** judgment.

## Expected values worked out by hand

- **Why:** a value copied from what the code returns proves only that the code does what it does.
  The working is shown so that the user can check the rule, not the arithmetic of a program.
- **How sure:** judgment.

## Each line names the bug it catches

- **Why:** agents write many tests easily, and many say the same thing. Two lines that catch the
  same bug show themselves, and one goes.
- **What it rests on:** in devloop's own guard, one test of 32 caught nothing at all. It looked
  right in review, and was found only by breaking the code on purpose.
- **How sure:** the column alone did not find that one, so it does not replace that step in
  [work-issue](work-issue.md).

## Preparation is a commit of its own

- **Why:** a refactor mixed with new behavior cannot be reviewed as either. Alone, it has one simple
  claim: nothing changed.
- **Rejected:** always a separate issue, too heavy for a small one; inside the code commit.
- **How sure:** judgment.
