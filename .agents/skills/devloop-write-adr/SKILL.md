---
name: devloop-write-adr
description: Use this skill when a design decision may need an architecture decision record (ADR), when writing, changing or superseding an ADR, or when work conflicts with an accepted one. Also use it when the user asks to "write down" or "record" a design or architecture choice.
---

# Write an ADR

An ADR binds code that does not exist yet, read by someone who was not there. So it
is written only when needed, and says exactly what it binds and why.

## Where we are

A discussion or a planning step calls this skill once a design decision is made.
Business and process decisions are not ADRs; they go to the project's decision
records.

## Read first

- The ADR index (`.agents/process.md` says where), then any ADR on the same subject.
- The discussion that led to the decision, and its evidence.

## Steps

1. **Does it need an ADR?** Ask in order. The first "no" ends it: put the
   decision in the design doc, the conventions or a comment instead.
   1. Is it costly to reverse?
   2. Was a real alternative rejected?
   3. Does it govern code beyond this change?
   4. Is it about the design, not tooling or a convention?
   5. Would a fresh session, without this ADR, likely choose otherwise?

   More than one decision → one ADR each.

2. **Reason it out before writing.** Follow [reasoning.md](references/reasoning.md):
   the harm, the options, the invariant, the cases. Do not fill in the template first:
   a complete template makes a wrong decision look finished.

3. **Choose the guard** with [guards.md](references/guards.md).

4. **Write it** from [the template](assets/adr.md), with status `proposed`. Follow the
   wording rules in [reasoning.md](references/reasoning.md).

5. **Have a fresh reader check it**, following
   [reader-check.md](references/reader-check.md). At most two rounds.

6. Show the user the ADR, the cases, and any flag the reader check left, each as a
   choice.

   ■ STOP: the user accepts, changes or rejects it. Only the user moves an ADR to
   `accepted`.

7. **Update the index** ([template](assets/adr-index.md)). Add the guard in the same
   pull request as the ADR, or in the issue that first builds what it guards; the
   ADR then names that issue.

## Changing an accepted ADR

- **The change contradicts the decision:** write a new ADR that supersedes it. When
  the user accepts it, set the old one to `superseded by ADR-NNNN`.
- **It does not** (a clearer term, a missing case): with the user's OK, edit it in
  place and add a line to its Log.

Either way the index and the guard change in the same pull request. Never edit an ADR
to make existing code fit it.

## Done when

The ADR is accepted or rejected by the user, the index has its line, and its guard
exists or is named in an issue. A rejected ADR stays, so the question is not argued
again.

## Go back when

- No concrete harm can be named, or there is only one real option: return to the
  discussion.
- Two accepted ADRs contradict each other: stop and take both to the user. Do not
  choose between them.
