# Reasoning an ADR out

Work through these in order and keep the notes: the reader check needs the cases.

## 1. The harm

Tell one concrete scenario of what goes wrong if nobody decides. No scenario, no ADR.

> Two scenes each start their own timer. The learner pauses, one stops, and the voice
> runs on over a frozen picture.

## 2. The options

At least two that someone could reasonably choose, each with its cost and its
evidence (code, a spike, a source). An option nobody would pick does not count.

## 3. The invariant

What must stay true, whatever the code looks like. Try the sentence with two tests:

- **Swap the mechanism.** Name two other mechanisms that would serve the same
  reason. If the sentence forbids them, it binds a mechanism: move that to the
  design doc and state what they have in common.
- **Halve or double each number.** If the reason still holds, the number is tuning:
  take it out. Keep a number only when it is the decision itself.

> Binds too much: "The clock ticks every 100 ms with `setInterval`."
> The invariant: "Everything in a lesson that moves or speaks takes its time from the
> lesson's one clock."

## 4. The cases

Before writing Governs and Does not govern, list real pieces of code or changes:
some allowed, some forbidden, and above all some at the border. Give each a verdict and
the reason. Then draw the two lists from them. A case you cannot decide is a gap in
the decision, not in the wording.

## 5. Wording

- State the constraint and its reason, not the mechanism.
- "Must" and "must not" for what binds; never "should". Say where it applies; avoid
  "always", "never" and "anywhere" without a bound.
- Define or link every term. A definition is a closed list, not "such as".
- The Context carries every reason the Decision rests on.
- The Gain claims no more than the guard enforces.
- Give one example that is allowed and one that is forbidden.
- One decision, about one page.
