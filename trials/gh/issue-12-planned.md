## Outcome

A learner can pause a lesson and go on from the same place.

**Must not break:** playing a lesson from the start.

## Contributes to

The milestone "Learners control the lesson".

## Depends on

None.

## Design

`player.js` gets a function `pause()`. It stops the sound and keeps the place. `play()` then goes on from there. `pause()` does nothing when no lesson is playing.

- **Assumes:** nothing new.
- **ADRs:** none.

## Preparation

None.

## Done when

- [ ] The lines of the test plan pass. Checked by: `npm test`

## Test plan

| # | Given / when / then | Expected, and how it was worked out | Level | The bug it catches |
|---|---|---|---|---|
| 1 | A lesson is at 10 seconds; it is paused, and played again | it goes on at 10 seconds | unit | starting again from 0 |
| 2 | Nothing is playing; pause | nothing happens, no error | unit | an error on a second click |

**Existing tests that will change:** none.

## Not in this issue

- A button on the page.
