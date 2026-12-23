# Why the seven rules

The rules are in [agents-block.md](../package/agents-block.md). A rule is there only if breaking it
does harm in a session where no skill was loaded. Everything else is in the skill that needs it.

## 1. Stay on the same page

- **Why:** the agent has read the code and thought it over; the user sees only the message. An
  approval given without the background is not a decision. A term used for two things does the same
  harm: "the tests" may be the project's or the tool's.
- **Rejected:** short messages with links to the details. They are quicker to write, and leave the
  user to rebuild the picture alone.
- **How sure:** judgment. This is the goal of devloop, more than a finding.

## 2. Simple, not easy

- **Why:** the easy change is the one near at hand, and it often ties two concerns together. An
  agent copies the patterns it finds, so a tangle that is merged becomes the example for the next
  ten changes. "Only what the task needs" keeps the rule from being an excuse to build more.
- **Rejected:** "keep it simple" alone. It cannot be checked. A question with an answer can: would we
  be glad if the next ten changes copied this one?
- **How sure:** judgment.

## 3. The user reviews before each commit

- **Why:** it is the last moment when a change is small and cheap to undo. After several commits
  the user would be reviewing a pile, and skims.
- **Rejected:** one review of the whole pull request. By then the tests and the code are both done,
  and a wrong test has already shaped the code.
- **How sure:** judgment. The cost is real: the work waits for the user several times an issue.

## 4. Stop, do not work around

- **Why:** a failure often comes from an earlier step: a wrong design, a missing case. A workaround
  hides it, and later work is built on top. The rule names signals, because "stop when unsure" is
  never triggered by an agent that feels sure.
- **Rejected:** taking the cautious option and reporting it at the end. The user then finds a
  decision already built on.
- **How sure:** judgment. That the limit is the third approach, and not the second or the fifth, is a
  guess.

## 5. Never loosen a check to go green

- **Why:** a check that is changed to fit the code proves nothing, and still shows green, which is
  worse than having none. The user would trust it.
- **Enforced by:** for tests, the guard. It blocks a pull request in which a test changed after the
  test-red commit with no link to where that was agreed. For lint, the verify command and CI, only
  the review.
- **Rejected:** a warning instead of a block: warnings pile up until nobody reads them. And a guard
  inside one agent tool: it would hold only for the people who use that tool.
- **How sure:** the guard is tried: 37 tests, and each was seen to fail when the behavior it names
  was broken on purpose. On GitHub it was tried on
  [one pull request made for that](https://github.com/duongtdn/devloop/pull/14): it let a declared
  change through and blocked an undeclared one, while the tests themselves were green. It shows that
  a test changed; it cannot tell whether the reason was good.

## 6. An accepted ADR binds

- **Why:** an ADR (architecture decision record) exists because a new session would likely choose
  otherwise. If the agent may set it aside when it is in the way, it protects nothing. Only the user
  accepts one, since it limits work that nobody has seen yet.
- **Rejected:** treating ADRs as advice.
- **How sure:** judgment.

## 7. Do not edit devloop's files

- **Why:** an update replaces them, so an edit there would be lost without a word. A project that
  needs something else writes it in `.agents/process.md`, under Overrides, with the reason. Only the
  user adds one; otherwise an agent could excuse itself from a rule.
- **Rejected:** merging local edits into each update. Every project would drift its own way, and
  nobody could say which rules hold.
- **How sure:** judgment.

## The table of skills

- **Why it is in the block:** agent tools pick a skill by its description, and may miss. The table
  gives them a second chance, and shows a person what exists.
- **What it rests on:** we tried two skills in Claude Code and Codex, one or two runs each. Both
  found the skills in the folder each one reads, and went from one skill to another by its name.
  Later, 22 requests that name no skill were tried in Claude Code, 88 sessions in all: the right one of
  the eight skills started each time, and none where none should. In one session for each skill, none passed a stop. See
  [the results](../trials/results.md), which also say what they do not show.
- **How sure:** tried in Claude Code, on one small project. The eight skills have not been tried in any
  other tool, nor without the table, so what the table itself adds is not known.
