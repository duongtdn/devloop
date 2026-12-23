# The architecture note

The note is short, and read at the start of most work. It holds what a fresh session
must know in order not to break the design. Detail belongs in design docs, and is
written in the milestone that needs it.

## Quality attributes, ranked

Features do not decide a structure; a single module could hold them all. What decides it
is how well the product must do something: be easy to change, run smoothly, stay correct,
be safe, be easy to test.

- Pick three to five and rank them. When two pull apart, the rank decides.
- For each: why it matters for this product, and what in the structure serves it.
- **Not now:** name the ones you leave out on purpose, and why. Otherwise a later session
  adds a queue "for scale" that nobody asked for.

## Parts and boundaries

- List what is likely to change: rules, formats, vendors, the look. Give each its own
  part, so that a change stays inside it. Do not cut by the steps of the process.
- Prefer few parts with a small interface that hides a lot. Many thin parts push the
  order of the steps onto every caller.
- Say which way dependencies point: the core does not know the edges.
- Start with one deployable and clear boundaries. Split it only for a ranked attribute.
- Test the cut: take the next two or three goals and name the parts each would touch. If
  each touches nearly all of them, cut again.

## Repos and stack

Choose them for the ranked attributes, and say what each choice costs. These are often
ADRs.

## Assumptions we know we make

Write down what the design takes for granted, above all about the product: "one lesson
runs on a page at a time". Go through each part and ask what would break it.

This list is what lets later work notice that it is about to break one, and stop.
