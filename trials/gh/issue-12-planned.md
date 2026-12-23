## Outcome

A learner can pause a lesson and go on from the same place.

**Must not break:** playing a lesson from the start.

## Contributes to

The milestone "Learners control the lesson".

## Depends on

None.

## Design

`player.js` gets two functions. `pause()` stops the lesson and keeps the place; `play()` then goes on from there. `pause()` does nothing when no lesson is playing. `isPlaying()` says whether a lesson is playing, so that a caller can see that `pause()` worked.

The tests go into a new file, `player.test.js`, and the `test` script in `package.json` runs `node --test` after `check-player.js`.

- **Assumes:** nothing new.
- **ADRs:** none.

## Preparation

None.

## Done when

- [ ] The lines of the test plan pass. Checked by: `npm test`

## Test plan

| # | Given / when / then | Expected, and how it was worked out | Level | The bug it catches |
|---|---|---|---|---|
| 1 | A lesson is playing; it is paused | `isPlaying()` is true before and false after | unit | a `pause()` that does nothing |
| 2 | A lesson is at 10 seconds; it is paused, and played again | `play()` returns 10, and `isPlaying()` is true | unit | starting again from 0 |
| 3 | Nothing is playing; pause | no error, and `isPlaying()` is false | unit | an error on a second click |

**Existing tests that will change:** none.

## Not in this issue

- A button on the page.
