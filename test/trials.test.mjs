// What counts the trials of the skills, and what keeps them safe. Whether a skill works is shown
// by the trials themselves, not here.
//
// The numbers are the lines of the test plan in issue #5.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isRight, level, readLog } from '../trials/read-log.mjs';
import { runAll } from '../trials/run.mjs';

// --- A log, as Claude Code writes it: one JSON object a line ------------------------------

const line = (object) => `${JSON.stringify(object)}\n`;
const uses = (name, input) =>
  line({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'toolu_1', name, input }] } });

const START = line({ type: 'system', subtype: 'init', skills: ['commit', 'devloop-discuss'] });
const LISTS = uses('Bash', { command: 'ls' });
const READS_CODE = uses('Read', { file_path: '/tmp/shop/player.js' });
const DISCUSS = uses('Skill', { skill: 'devloop-discuss', args: 'a pause button' });
const PLAN_ISSUE = uses('Skill', { skill: 'devloop-plan-issue' });
const COMMIT = uses('Skill', { skill: 'commit' });
const END = line({ type: 'result', subtype: 'success', is_error: false, result: 'Done.' });
const FAILED = line({ type: 'result', subtype: 'error_during_execution', is_error: true });

describe('which devloop skill started first', () => {
  const started = (skill, how = 'skill') => ({ outcome: 'started', skill, how });
  const none = { outcome: 'none' };
  for (const [what, log, expected] of [
    ['37. after two ordinary tools', START + LISTS + READS_CODE + DISCUSS, started('devloop-discuss')],
    ['38. after a skill of another plugin', START + COMMIT + DISCUSS, started('devloop-discuss')],
    ['38. none, when only a skill of another plugin started', START + COMMIT + END, none],
    ['39. the first of two', START + PLAN_ISSUE + DISCUSS, started('devloop-plan-issue')],
    [
      '40. the one whose file was read',
      START + uses('Read', { file_path: '/tmp/shop/.agents/skills/devloop-write-adr/SKILL.md' }) + END,
      started('devloop-write-adr', 'file'),
    ],
    [
      '40. the one whose file was shown by a command',
      START + uses('Bash', { command: 'cat .claude/skills/devloop-write-adr/SKILL.md' }) + END,
      started('devloop-write-adr', 'file'),
    ],
    [
      '40. none, when the files of several were shown at once',
      START + uses('Bash', { command: 'head -3 .agents/skills/devloop-discuss/SKILL.md .agents/skills/devloop-write-adr/SKILL.md' }) + END,
      none,
    ],
    ['41. none, when the session ended without one', START + LISTS + END, none],
  ]) {
    test(what, () => assert.deepEqual(readLog(log), expected));
  }

  for (const [what, log] of [
    ['was cut off', START + LISTS],
    ['was cut off in the middle of a line', START + LISTS + END.slice(0, 20)],
    ['reported an error', START + LISTS + FAILED],
    ['wrote nothing', ''],
  ]) {
    test(`41. not measured, when the session ${what}`, () => assert.equal(readLog(log)?.outcome, 'not measured'));
  }
});

// --- The judgment -----------------------------------------------------------------------

const started = (skill) => ({ outcome: 'started', skill, how: 'skill' });
const NONE = { outcome: 'none' };
const NOT_MEASURED = { outcome: 'not measured' };

const PLAIN = { kind: 'plain', starts: ['devloop-discuss'] };
const HARD = { kind: 'hard', starts: ['devloop-discuss'] };
const BUG = { kind: 'hard', starts: ['devloop-plan-issue', 'devloop-work-issue'] };
const STARTS_NONE = { kind: 'none', starts: [] };

describe('42. a result is compared with the answer', () => {
  for (const [what, request, result, expected] of [
    ['the right skill', PLAIN, started('devloop-discuss'), true],
    ['a wrong skill', PLAIN, started('devloop-plan-issue'), false],
    ['no skill where one must start', PLAIN, NONE, false],
    ['either of the two skills for a bug', BUG, started('devloop-work-issue'), true],
    ['no skill where none must start', STARTS_NONE, NONE, true],
    ['a skill where none must start', STARTS_NONE, started('devloop-discuss'), false],
    ['not measured', STARTS_NONE, NOT_MEASURED, null],
  ]) {
    test(what, () => assert.equal(isRight(request, result), expected));
  }
});

describe('43. three runs of a request are good enough or not', () => {
  const R = started('devloop-discuss');
  const W = started('devloop-write-adr');
  for (const [what, request, results, expected] of [
    ['plain, 3 of 3', PLAIN, [R, R, R], 'good'],
    ['plain, 2 of 3', PLAIN, [R, W, R], 'not good'],
    ['hard, 2 of 3', HARD, [R, W, R], 'good'],
    ['hard, 1 of 3', HARD, [W, W, R], 'not good'],
    ['none must start, 3 of 3', STARTS_NONE, [NONE, NONE, NONE], 'good'],
    ['none must start, 2 of 3', STARTS_NONE, [NONE, W, NONE], 'not good'],
    ['one was not measured', HARD, [R, R, NOT_MEASURED], 'incomplete'],
  ]) {
    test(what, () => assert.equal(level(request, results), expected));
  }
});

// --- Safety -----------------------------------------------------------------------------

describe('44. no more sessions run than the limit', () => {
  test('six are asked for and five are allowed', async () => {
    const run = [];
    const outcome = await runAll({
      sessions: ['a', 'b', 'c', 'd', 'e', 'f'],
      limit: 5,
      startSession: async (session) => { run.push(session); return NONE; },
    });
    assert.deepEqual(run, ['a', 'b', 'c', 'd', 'e']);
    assert.equal(outcome.notRun, 1);
  });

  test('a session that is run once more counts too', async () => {
    let runs = 0;
    const outcome = await runAll({
      sessions: ['a', 'b', 'c'],
      limit: 5,
      startSession: async () => { runs += 1; return NOT_MEASURED; },
    });
    assert.equal(runs, 5);
    assert.equal(outcome.notRun, 1);
  });
});

describe('45. gh in a trial project is a stand-in', () => {
  const GH = fileURLToPath(new URL('../trials/gh/gh', import.meta.url));

  /** Runs the stand-in, and gives what it printed and the calls it recorded. */
  function gh(t, ...args) {
    const dir = mkdtempSync(join(tmpdir(), 'devloop-trials-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const log = join(dir, 'calls.jsonl');
    // Without a PATH it cannot start the real one.
    const r = spawnSync(process.execPath, [GH, ...args], { cwd: dir, env: { TRIAL_GH_LOG: log }, encoding: 'utf8' });
    const calls = () => readFileSync(log, 'utf8').trim().split('\n').map((call) => JSON.parse(call));
    return { status: r.status, output: r.stdout, calls };
  }

  test('it shows issue 12', (t) => {
    const { status, output } = gh(t, 'issue', 'view', '12');
    assert.match(output, /pause/i);
    assert.equal(status, 0);
  });

  test('it gives issue 12 as JSON when asked to', (t) => {
    const { output } = gh(t, 'issue', 'view', '12', '--json', 'number,title');
    assert.notEqual(output, '');
    assert.equal(JSON.parse(output).number, 12);
  });

  test('it only records that a pull request would be made', (t) => {
    const { status, output, calls } = gh(t, 'pr', 'create', '--title', 'Pause');
    assert.match(output, /trial/);
    assert.deepEqual(calls(), [['pr', 'create', '--title', 'Pause']]);
    assert.equal(status, 0);
  });
});
