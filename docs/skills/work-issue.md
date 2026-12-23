# Why `devloop-work-issue` works this way

The skill: [SKILL.md](../../package/skills/devloop-work-issue/SKILL.md).

## Tests first, as a batch

- **Why:** the user reviews all the tests of an issue in one sitting, before there is code to
  defend. One test at a time would mean a review for each, or none.
- **What speaks against it:** Kent Beck, in
  [Canon TDD](https://newsletter.kentbeck.com/p/canon-tdd), calls turning the whole list into tests
  first a mistake: the first test that passes may change a decision, and the others are then rework.
  So there are three conditions:
  1. the interface is settled before the tests, by a spike if it is not certain;
  2. the batch is small enough to review in one sitting, or the issue is split;
  3. the code goes green one test at a time.
- **What to expect:** Birgitta Böckeler, in [TDD inside the agent
  loop](https://martinfowler.com/articles/exploring-gen-ai/tdd-in-the-agent-loop.html), found no
  clear difference in quality between agents that worked with TDD and without it, at about three
  times the tokens or more. The sample was very small and the tasks were too. So we do not claim
  that this order makes better code. It is there for the user's review and understanding.
- **Rejected:** one test at a time with the user; tests after the code.
- **How sure:** sourced for the risks; judgment for the choice.

## Tests are frozen once reviewed

- **Why:** the easiest way to green is to change the test. If a reviewed test can change without a
  word, the review meant nothing. A wrong test can still change: the work goes back, in the open.
- **Rejected:** allowing small fixes. Nobody can say where small ends.
- **How sure:** the guard is tried; see [rule 5](../rules.md#5-never-loosen-a-check-to-go-green).

## Each test is proven by breaking the code

- **Why:** a red test shows that it fails when there is no code. It does not show that it fails when
  the code is wrong.
- **What it rests on:** building the guard, this step found one test that caught nothing and one
  agreed behavior that had no test. Every test was green at the time. Trying to get around the guard
  by hand found two more holes.
- **Rejected:** a coverage target. It counts lines that ran, not behavior that was checked.
- **How sure:** tried, once, on one script.

## A report that explains first

- **Why:** a list of green checks asks the user to trust. What changed, a picture, an order to read
  in and where to look hardest let them understand. The parts not done are in it, because what is
  missing cannot be seen in a diff.
- **Rejected:** the diff with a checklist; asking the user to explain the change back, which is
  thorough and tiring.
- **How sure:** judgment.

## A merge commit, not a squash

- **Why:** the test commit is the evidence that the tests came first, and the guard reads it. A
  squash removes it.
- **How sure:** follows from how the guard works.
