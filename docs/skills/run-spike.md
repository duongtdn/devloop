# Why `devloop-run-spike` works this way

The skill: [SKILL.md](../../package/skills/devloop-run-spike/SKILL.md).

## The question and its consequences come first

- **Why:** once a result is seen, it is easy to find that it supports what one already wanted.
  Writing "if we see this, we choose that" beforehand closes that door. It also shows the spikes not
  worth running: those where every result leads to the same choice.
- **Rejected:** trying things and writing down what was learned.
- **How sure:** judgment.

## The agent starts a small one itself

- **Why:** if each needs an approval, the agent will guess instead, since that is less trouble. A
  small experiment on the user's machine is cheap, and one line tells the user it is happening.
  Money, time and anything outside the machine are the user's to spend, so there it asks.
- **Rejected:** asking before every spike.
- **How sure:** judgment.

## A spike is part of a discussion, not an issue

- **Why:** its product is an answer. As an issue it would wait in a queue while the decision that
  needs it goes ahead without it.
- **Rejected:** a spike issue with its own pull request.
- **How sure:** judgment.

## The code is a frozen record

- **Why:** code written to answer a question has no tests and no design. If the product could use
  it, it would become the design by accident. It is kept, not deleted, so that the result can be
  checked.
- **Rejected:** growing the spike into the feature; deleting it.
- **How sure:** judgment.
