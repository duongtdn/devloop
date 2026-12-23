# Why `devloop-write-adr` works this way

The skill: [SKILL.md](../../package/skills/devloop-write-adr/SKILL.md).

## Five questions before writing one

- **Why:** every ADR is read before work that it may bind. Too many, and the ones that matter are
  skimmed. The last question matters most with agents: if a fresh session would choose the same
  anyway, the record protects nothing.
- **Rejected:** an ADR for every design choice.
- **How sure:** judgment.

## The invariant, not the mechanism

- **Why:** a rule that names a mechanism ("every 100 ms") forbids better ones for no reason, and one
  day the work must break it. Swapping the mechanism and doubling the number are two quick ways to
  notice.
- **Rejected:** describing the chosen solution as the decision. That belongs in the design doc.
- **How sure:** tried, but little; see the next entry.

## A fresh reader checks it

- **Why:** the writer knows what was meant and cannot see what the text leaves out.
- **What it rests on:** we ran it on three existing ADRs, with 27 cases and three readers.
  - The readers gave the same verdict in 26 of the 27, so a vote finds little. One reader is enough.
  - Low confidence was the useful sign: it covered 9 of the 11 cases we had marked as borderline.
  - Text that binds too much is read with high confidence. Only the question "does the reason
    require this?" caught it.
  - One ADR was rewritten with the steps in this skill. Of its nine cases, eight were then read with
    high confidence instead of five, and none was left as "cannot tell" instead of two.
- **Two rounds at most, because** each rewrite opened new borderline cases. The rest are choices for
  the user, not faults in the text.
- **Rejected:** several readers voting; checking until nothing is left.
- **How sure:** tried, but little. One family of models wrote and read, and the rewrite was tried on
  one ADR. It shows a direction, not a rate.

## Each one names its guard

- **Why:** a decision that nothing checks erodes one small exception at a time. Naming "review only"
  is allowed, and honest: it says that a person must remember.
- **Rejected:** requiring an automated check for all. Some decisions cannot be checked without
  judgment, and a bad check is ignored.
- **How sure:** judgment.

## An index, read first

- **Why:** reading every ADR before every issue costs more as they grow, so in the end nobody does.
  One line each is enough to know which to open.
- **How sure:** judgment.
