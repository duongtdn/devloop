// Only for the trial of the guard on GitHub. It is never merged.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer } from '../scripts/trial.mjs';

test('the answer is still 42', () => {
  assert.equal(answer, 42);
});
