# Why `devloop-discuss` works this way

The skill: [SKILL.md](../../package/skills/devloop-discuss/SKILL.md).

## One question at a time

- **Why:** several questions in one message get one short answer, and nobody can say later which of
  them it settled. Those that others depend on come first, so an answer is not undone by the next.
- **Rejected:** a questionnaire. It is faster to send, and moves the work of ordering to the user.
- **How sure:** judgment.

## Two weights

- **Why:** the full form (picture, evidence, options, recommendation) is slow to read. Used for
  everything, it hides the questions that deserve it. The weight follows what a wrong choice costs
  to undo; when unsure, full.
- **Rejected:** always full, and leaving the weight to the agent's taste.
- **How sure:** judgment.

## Options that differ in substance, and what the next change would cost

- **Why:** an agent can always add two weak options to make its favorite look chosen. Asking what
  the likely next change costs under each one brings out the price that "easy now" hides.
- **Rejected:** the recommendation alone. The user could only trust it, not judge it.
- **How sure:** judgment.

## Recorded at once

- **Why:** a chat is lost with its session, and an agent's memory of a long one is a summary. The
  note is what the next session has.
- **Rejected:** writing the note at the end. By then the reasons are blurred, and a session that
  breaks off leaves nothing.
- **How sure:** judgment.

## The issue is the note while it is being planned

- **Why:** the plan of an issue must stand in the issue alone. A meeting note beside it would hold the
  same decisions a second time, and the two would drift apart. Any note is opened only after the user
  agreed on the list, so that no file appears before anyone agreed to anything.
- **What it rests on:** three issues of this repository were planned like that, and the first two were
  built from the issue alone. In one trial session, the skill as it was before tried to write a note
  about a pause button, in a project with one README, before the user had answered.
- **Rejected:** no note at all unless asked for: a session that breaks off would lose the decisions. The
  same rule for a milestone: it is not on GitHub until the user has agreed to it, so there is no other
  place to write yet.
  With the skill as it is now, one session wrote its note only after the user agreed, and one that
  planned an issue made no note and wrote to the issue; see [the results](../../trials/results.md).
- **How sure:** tried, but little.
