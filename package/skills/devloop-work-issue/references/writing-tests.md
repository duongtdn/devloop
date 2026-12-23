# Writing the tests

A good test fails when the behavior breaks and stays green when only the structure
changes. Ask both of every test: *if the code were rewritten with the same behavior, would
it still pass? If the behavior broke, would this test fail?*

## Every test

- **The name is the behavior and its outcome:** "an expired coupon is rejected", not
  "test apply coupon". An "and" usually means two tests.
- **One behavior.** Given, when and then are visible, with one "when".
- **Through the public interface,** the way a real caller would.
- **Assert what can be observed:** a result, a state, something sent. Not which internal
  function was called.
- **Expected values are written out**, as in the test plan. No formula, loop or condition
  in a test. A table of cases is fine when each row has its own expected value.
- **Assert our own stable values,** such as an error code. Never the wording of a message,
  least of all a third party's.
- **A failure explains itself:** compare values, so that it shows expected and actual.
- **The values that decide the outcome are in the test.** Hide only what does not matter.
- **The same result every time.** Pass in the clock, randomness and ids. No sleep, no
  real network, no dependence on order, time zone or another test's data.

## Standing in for a dependency

Prefer, in this order:

1. the real thing, when it is fast and has no effect outside the test;
2. a fake: a small working version, such as a store in memory;
3. a stub that returns a fixed answer;
4. a mock that checks the call, only when the call is the behavior: a mail is sent, a
   payment is asked for.

Put a third party behind an interface of our own and fake that. Run the same tests against
the fake and the real one where you can, or the fake will drift from it.

## Never

- Weaken, skip or delete a test, or loosen what it accepts, to get to green.
- Copy what the code returned into the expected value. The exception is a test planned as a
  record of existing behavior.
- Make production code notice that it is being tested, or open it up only for a test.
- Add retries to a flaky test. Find the cause; it is often in the design.
