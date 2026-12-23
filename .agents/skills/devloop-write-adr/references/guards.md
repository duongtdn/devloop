# Choosing the guard

The guard fills "Enforced by". Prose alone is forgotten; a check is not.

| The decision is… | Guard |
|---|---|
| checkable by a machine, and likely to erode quietly (imports, layers, a type) | An automated structure check, run by the verify command |
| a behavior of the product | An ordinary test, from the issue's test plan |
| hard to break without anyone noticing (the language, the database) | Review only, with that reason written down |
| not checkable without judgment ("readable") | Rewrite the decision until it is, or say review only and claim no more |

A structure check:

- **says what to do.** Its message names the ADR, what was found and where, and the
  allowed way. The one who reads it is usually an agent about to fix it.
- **is fast and never flaky.** A guard that fails at random teaches everyone to ignore it.
- **is seen failing once**, on a deliberate violation, before it is trusted.
- **on old code, only tightens.** Record today's number of violations and fail when it
  grows.
- **links both ways:** the ADR names the check, the check names the ADR.
