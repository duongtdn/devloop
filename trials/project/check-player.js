import assert from 'node:assert/strict';
import { moveTo, play } from './player.js';

assert.equal(play(), 0, 'a lesson starts at 0');
moveTo(10);
assert.equal(play(), 10, 'a lesson plays from the place it was moved to');
console.log('2 checks passed');
