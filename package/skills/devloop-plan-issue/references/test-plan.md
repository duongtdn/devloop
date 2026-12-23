# The test plan

A list the user can read in a few minutes, in the words of the product. It is the
contract; the test code only spells it out.

## One line per behavior

| # | Given / when / then | Expected, and how it was worked out | Level | The bug it catches |
|---|---|---|---|---|
| 1 | An order of exactly $50.00 | pays shipping: the rule says "over $50" | unit | `>=` for `>` |

- **Trace.** Every behavior of the design has a line, or a stated reason for having
  none. Every line belongs to a behavior of the design.
- **Look for cases** in this order: the normal one; each limit, exactly on it; empty,
  one, many; wrong input and every failure the design names; order and timing (twice,
  reversed, after a failure); what must stay as it is.
- **Expected values come from the requirement,** worked out by hand and shown. Never from
  running the code.
- **What must always agree.** If several places depend on one value, plan a test that
  they agree, not only one for each value.
- **Only our code.** Do not test the language, the framework or a library.
- **No repeats.** Name the bug each line catches. If another line catches it too, drop
  one. Variants of one behavior share a line with a table of values.
- **The lowest level that shows it truly:** unit, then integration, then end to end. A
  rule of the product is never proven end to end only.
- **No design in the list** ("uses a cache", "calls the repository").

A question the design does not answer ("is $50.00 itself free?") goes to the user. Do not
choose an answer and note it for later.

## Existing tests that will change

If the requirement makes an existing test wrong, list it here, so the user decides now.
After the test commit, any other change to a test means going back.

| Test | Now | Will be | Why |
|---|---|---|---|

Keep what the test is about. If a new rule only disturbs its data, change the data, not
what it expects.

## Code that has no tests

Before changing it, plan tests that record what it does today, through its public
interface. They belong to the preparation, before the new tests. Name them as records of
current behavior. If what they record looks wrong, tell the user; do not fix it on the
way.
