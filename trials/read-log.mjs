// Reads the log of one trial session (`claude -p --output-format stream-json --verbose`) and
// judges it. Stub: not built yet.

/**
 * What happened first: `{ outcome: 'started', skill, how }`, where `how` is 'skill' or 'file';
 * `{ outcome: 'none' }`; or `{ outcome: 'not measured' }`.
 */
export function readLog(text) {}

/** Is the result the answer that was fixed for the request? Null when it was not measured. */
export function isRight(request, result) {}

/** Of all runs of one request: 'good', 'not good', or 'incomplete' when one was not measured. */
export function level(request, results) {}
