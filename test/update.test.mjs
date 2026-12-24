// The contract of `devloop update`: it moves an installed devloop to this version, shows every
// change before it writes, and leaves what is the project's as it was.
//
// The numbers are the lines of the test plan in issue #8. Line 70 takes away a right, which does
// not stop root: run it as an ordinary user.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync,
  realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { update } from '../cli/update.mjs';
import { isNewer } from '../cli/versions.mjs';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const VERSION = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version;
const RULES = readFileSync(join(REPO, 'package/agents-block.md'), 'latin1');

const UP_TO_DATE = 0;
const NOT_UP_TO_DATE = 1;

// --- Helpers ----------------------------------------------------------------------------

/** Nothing from the machine's own git settings may change a result. */
const ENV = {
  PATH: process.env.PATH,
  HOME: '/nonexistent',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@example.com',
  GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@example.com',
};

/** An empty temporary folder, removed after the test. */
function makeFolder(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'devloop-update-')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function run(cwd, command, args, env = ENV) {
  // It has no terminal; a "y" waits in its input all the same.
  const r = spawnSync(command, args, { cwd, env, encoding: 'utf8', input: 'y\n', timeout: 20_000 });
  return { status: r.status, output: r.stdout + r.stderr };
}

function mustRun(...args) {
  const r = run(...args);
  assert.equal(r.status, 0, `setup: ${r.output}`);
}

const git = (dir, ...args) => mustRun(dir, 'git', args);

function commit(dir) {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'a commit');
}

function write(dir, path, text) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text, 'latin1');
}

/** Latin1 gives one character for each byte, so that no byte can change unseen. */
const read = (dir, path) => readFileSync(join(dir, path), 'latin1');

function edit(dir, path, from, to) {
  const old = read(dir, path);
  assert.ok(old.includes(from), `setup: no "${from}" in ${path}`);
  write(dir, path, old.replace(from, to));
}

/** Everything in a folder except `.git`: the text of a file, the target of a link, "folder". */
function contents(dir, prefix = '') {
  const found = {};
  for (const entry of readdirSync(join(dir, prefix), { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (path === '.git') continue;
    if (entry.isSymbolicLink()) found[path] = `link to ${readlinkSync(join(dir, path))}`;
    else if (entry.isDirectory()) Object.assign(found, { [path]: 'folder' }, contents(dir, `${path}/`));
    else found[path] = read(dir, path);
  }
  return found;
}

/** A devloop 0.0.9: another guard and block, a skill `devloop-old`, and no `devloop-discuss`. */
let old;
before(() => {
  old = mkdtempSync(join(tmpdir(), 'devloop-old-'));
  for (const path of ['cli', 'package', 'package.json']) cpSync(join(REPO, path), join(old, path), { recursive: true });
  edit(old, 'package.json', `"version": "${VERSION}"`, '"version": "0.0.9"');
  edit(old, 'package/agents-block.md', 'That comes before speed.', 'Old text.');
  write(old, 'package/guard/guard.mjs', '// the old guard\n');
  write(old, 'package/skills/devloop-old/SKILL.md', 'an old skill\n');
  rmSync(join(old, 'package/skills/devloop-discuss'), { recursive: true });
});
after(() => rmSync(old, { recursive: true, force: true }));

/**
 * A repository in which the devloop at `from` was installed. `prepare` is what happens in it
 * before `init`, `change` what happens after it. All of that is committed.
 */
function makeInstalled(t, { from = old, prepare = () => {}, change = () => {} } = {}) {
  const dir = makeFolder(t);
  git(dir, 'init', '-q', '-b', 'main');
  prepare(dir);
  mustRun(dir, process.execPath, [join(from, 'cli/devloop.mjs'), 'init', '--yes']);
  change(dir);
  commit(dir);
  return dir;
}

/** What `init` of this version creates in a new project. */
const freshlyInstalled = (t) => contents(makeInstalled(t, { from: REPO }));

const installedVersion = (dir) => read(dir, '.agents/devloop/version').trim();

/** Runs the real command. */
const devloopUpdate = (dir, ...options) => run(dir, process.execPath, [join(REPO, 'cli/devloop.mjs'), 'update', ...options]);

/**
 * Calls `update` with a user who gives `answer`. `whileAsking` is what happens in the project
 * while the question waits.
 */
async function updateAnswering(dir, answer, whileAsking = () => {}) {
  const printed = [];
  let asked = false;
  const status = await update({
    cwd: dir,
    print: (text) => printed.push(text),
    ask: async () => {
      asked = true;
      whileAsking();
      return answer;
    },
  });
  return { status, asked, output: printed.join('\n') };
}

/** The changes that were shown, such as "removed CLAUDE.md". A whole folder is one line, with a "/". */
const changesIn = (output) =>
  [...output.matchAll(/^ {2}(added|changed|removed) +(\S+)/gm)].map(([, kind, path]) => `${kind} ${path}`).sort();

/** The paths that were named as a problem. */
const problemsIn = (output) => [...output.matchAll(/^problem: ([^\s:]+)/gm)].map(([, path]) => path).sort();

// --- What is updated --------------------------------------------------------------------

describe('an older devloop is moved to this version', { concurrency: true }, () => {
  test("56. devloop's files are those that init creates today", (t) => {
    const dir = makeInstalled(t, { change: (d) => edit(d, 'CLAUDE.md', '@AGENTS.md', 'an old line') });
    const { status, output } = devloopUpdate(dir, '--yes');
    assert.deepEqual(contents(dir), freshlyInstalled(t), output);
    assert.equal(status, UP_TO_DATE);
  });

  test("57. what is the project's stays, byte for byte", (t) => {
    const dir = makeInstalled(t, {
      prepare: (d) => {
        write(d, 'AGENTS.md', 'Our rule, with a byte that is not UTF-8: \xff\r\n');
        write(d, 'CLAUDE.md', 'Our notes.\n');
        write(d, '.agents/skills/mine/SKILL.md', 'our skill\n');
        write(d, '.claude/skills/ours/SKILL.md', 'our other skill\n');
        write(d, '.github/workflows/ci.yml', 'our workflow\n');
      },
      change: (d) => {
        appendFileSync(join(d, 'AGENTS.md'), '\nOur last rule.');
        appendFileSync(join(d, 'CLAUDE.md'), '\nOur last note.');
        write(d, '.agents/process.md', 'our values\n');
      },
    });
    const { output } = devloopUpdate(dir, '--yes');
    assert.equal(installedVersion(dir), VERSION, output);
    const found = contents(dir);
    assert.equal(found['AGENTS.md'], `Our rule, with a byte that is not UTF-8: \xff\r\n\n${RULES}\nOur last rule.`);
    assert.equal(found['CLAUDE.md'], 'Our notes.\n\n<!-- devloop:start -->\n@AGENTS.md\n<!-- devloop:end -->\n\nOur last note.');
    assert.equal(found['.agents/process.md'], 'our values\n');
    assert.equal(found['.agents/skills/mine/SKILL.md'], 'our skill\n');
    assert.equal(found['.claude/skills/ours/SKILL.md'], 'our other skill\n');
    assert.equal(found['.github/workflows/ci.yml'], 'our workflow\n');
  });

  for (const [what, change, expected] of [
    ['without markers', (d) => write(d, 'CLAUDE.md', 'Our notes.\n'), 'Our notes.\n'],
    ['that is a link to AGENTS.md', (d) => {
      unlinkSync(join(d, 'CLAUDE.md'));
      symlinkSync('AGENTS.md', join(d, 'CLAUDE.md'));
    }, 'link to AGENTS.md'],
  ]) {
    test(`58. a CLAUDE.md ${what} is left as it is`, (t) => {
      const dir = makeInstalled(t, { change });
      const { output } = devloopUpdate(dir, '--yes');
      assert.equal(installedVersion(dir), VERSION, output);
      assert.equal(contents(dir)['CLAUDE.md'], expected);
    });
  }

  test('62. the same version puts back what is missing or was edited, and only that', (t) => {
    const dir = makeInstalled(t, {
      from: REPO,
      change: (d) => {
        unlinkSync(join(d, '.claude/skills/devloop-discuss'));
        write(d, '.agents/devloop/guard.mjs', '// edited\n');
      },
    });
    const { status, output } = devloopUpdate(dir, '--yes');
    assert.deepEqual(changesIn(output), ['added .claude/skills/devloop-discuss', 'changed .agents/devloop/guard.mjs']);
    assert.deepEqual(contents(dir), freshlyInstalled(t));
    assert.equal(status, UP_TO_DATE);
  });
});

// --- The question -----------------------------------------------------------------------

describe('nothing changes unless the user has seen it and says yes', { concurrency: true }, () => {
  test('59. with no terminal it shows both versions and every change, and writes nothing', (t) => {
    const dir = makeInstalled(t, { change: (d) => edit(d, 'CLAUDE.md', '@AGENTS.md', 'an old line') });
    const installed = contents(dir);
    const { status, output } = devloopUpdate(dir);
    assert.deepEqual(changesIn(output), [
      'added .agents/skills/devloop-discuss/',
      'added .claude/skills/devloop-discuss',
      'changed .agents/devloop/guard.mjs',
      'changed .agents/devloop/version',
      'changed AGENTS.md',
      'changed CLAUDE.md',
      'removed .agents/skills/devloop-old/',
      'removed .claude/skills/devloop-old',
    ]);
    assert.ok(output.includes('0.0.9'), `no 0.0.9 in: ${output}`);
    assert.ok(output.includes(VERSION), `no ${VERSION} in: ${output}`);
    assert.deepEqual(contents(dir), installed);
    assert.equal(status, NOT_UP_TO_DATE);
  });

  test('60. the answer "y" updates', async (t) => {
    const dir = makeInstalled(t);
    const { status, output } = await updateAnswering(dir, 'y');
    assert.equal(installedVersion(dir), VERSION, output);
    assert.equal(status, UP_TO_DATE);
  });

  for (const [what, answer] of [['Enter', ''], ['"n"', 'n'], ['the end of the input', null]]) {
    test(`60. ${what} changes nothing`, async (t) => {
      const dir = makeInstalled(t);
      const installed = contents(dir);
      const { status, asked, output } = await updateAnswering(dir, answer);
      assert.ok(asked, `the user was not asked\n${output}`);
      assert.deepEqual(contents(dir), installed);
      assert.equal(status, NOT_UP_TO_DATE);
    });
  }

  test('61. where nothing differs it gives the version and does not ask', async (t) => {
    const dir = makeInstalled(t, { from: REPO });
    const installed = contents(dir);
    const { status, asked, output } = await updateAnswering(dir, 'y');
    assert.ok(output.includes(VERSION), `no ${VERSION} in: ${output}`);
    assert.equal(asked, false);
    assert.deepEqual(contents(dir), installed);
    assert.equal(status, UP_TO_DATE);
  });
});

// --- Versions ---------------------------------------------------------------------------

describe('it never goes back to an older version', { concurrency: true }, () => {
  test('63. a newer version that is installed stays', (t) => {
    const dir = makeInstalled(t, { change: (d) => write(d, '.agents/devloop/version', '99.0.0\n') });
    const installed = contents(dir);
    const { status, output } = devloopUpdate(dir, '--yes');
    assert.ok(output.includes('99.0.0'), `no 99.0.0 in: ${output}`);
    assert.ok(output.includes(VERSION), `no ${VERSION} in: ${output}`);
    assert.deepEqual(contents(dir), installed);
    assert.equal(status, NOT_UP_TO_DATE);
  });

  for (const [older, newer] of [['0.9.0', '0.10.0'], ['0.2.0-rc.1', '0.2.0']]) {
    test(`64. ${newer} is newer than ${older}`, () => {
      assert.deepEqual([isNewer(newer, older), isNewer(older, newer)], [true, false]);
    });
  }
});

// --- What stops it ----------------------------------------------------------------------

describe('a problem stops it before anything is written', { concurrency: true }, () => {
  test('65. devloop is not installed', (t) => {
    const dir = makeFolder(t);
    git(dir, 'init', '-q');
    const { status, output } = devloopUpdate(dir, '--yes');
    assert.match(output, /not installed/);
    assert.deepEqual(contents(dir), {});
    assert.equal(status, NOT_UP_TO_DATE);
  });

  test('65. there is no repository', (t) => {
    const dir = makeInstalled(t);
    rmSync(join(dir, '.git'), { recursive: true });
    const installed = contents(dir);
    const { status, output } = devloopUpdate(dir, '--yes');
    assert.match(output, /repository/);
    assert.deepEqual(contents(dir), installed);
    assert.equal(status, NOT_UP_TO_DATE);
  });

  test('65. there is no git command', (t) => {
    const dir = makeInstalled(t);
    const installed = contents(dir);
    const { status, output } = run(dir, process.execPath, [join(REPO, 'cli/devloop.mjs'), 'update', '--yes'], { ...ENV, PATH: makeFolder(t) });
    assert.match(output, /git/);
    assert.deepEqual(contents(dir), installed);
    assert.equal(status, NOT_UP_TO_DATE);
  });

  for (const [what, path, change] of [
    ['an edited skill', '.agents/skills/devloop-run-spike/SKILL.md', (d, path) => write(d, path, 'edited\n')],
    ['an edited AGENTS.md', 'AGENTS.md', (d, path) => appendFileSync(join(d, path), 'Our new rule.\n')],
    ["a new file in a skill's folder", '.agents/skills/devloop-run-spike/notes.md', (d, path) => write(d, path, 'new\n')],
  ]) {
    test(`66. ${what} that is not committed`, (t) => {
      const dir = makeInstalled(t);
      change(dir, path);
      const changed = contents(dir);
      const { status, output } = devloopUpdate(dir, '--yes');
      assert.deepEqual(problemsIn(output), [path], output);
      assert.deepEqual(contents(dir), changed);
      assert.equal(status, NOT_UP_TO_DATE);
    });
  }

  test("66. work on the project's own files does not stop it", (t) => {
    const dir = makeInstalled(t, { prepare: (d) => write(d, 'README.md', 'ours\n') });
    write(dir, 'README.md', 'ours, edited\n');
    write(dir, '.agents/process.md', 'our values, edited\n');
    const { status, output } = devloopUpdate(dir, '--yes');
    assert.equal(installedVersion(dir), VERSION, output);
    assert.equal(read(dir, 'README.md'), 'ours, edited\n');
    assert.equal(read(dir, '.agents/process.md'), 'our values, edited\n');
    assert.equal(status, UP_TO_DATE);
  });

  const START = '<!-- devloop:start';
  const END = '<!-- devloop:end -->';
  for (const [what, change] of [
    ['has no start marker', (d) => edit(d, 'AGENTS.md', START, '<!-- ours')],
    ['has no end marker', (d) => edit(d, 'AGENTS.md', END, '')],
    ['has two blocks', (d) => appendFileSync(join(d, 'AGENTS.md'), `\n${START} -->\nOur text.\n${END}\n`)],
  ]) {
    test(`67. an AGENTS.md that ${what}`, async (t) => {
      const dir = makeInstalled(t, { change });
      const installed = contents(dir);
      const { status, asked, output } = await updateAnswering(dir, 'y');
      assert.deepEqual(problemsIn(output), ['AGENTS.md'], output);
      assert.equal(asked, false);
      assert.deepEqual(contents(dir), installed);
      assert.equal(status, NOT_UP_TO_DATE);
    });
  }

  test('67. a folder that is a link is not followed out of the project', async (t) => {
    const outside = makeFolder(t);
    const dir = makeInstalled(t, {
      change: (d) => {
        renameSync(join(d, '.agents/skills'), join(outside, 'skills'));
        symlinkSync(join(outside, 'skills'), join(d, '.agents/skills'));
      },
    });
    const there = contents(outside);
    const { status, asked, output } = await updateAnswering(dir, 'y');
    assert.deepEqual(problemsIn(output), ['.agents/skills'], output);
    assert.equal(asked, false);
    assert.deepEqual(contents(outside), there);
    assert.equal(status, NOT_UP_TO_DATE);
  });
});

// --- Files that git ignores -------------------------------------------------------------

describe('files that git ignores do not stop it', { concurrency: true }, () => {
  const ignoring = { prepare: (d) => write(d, '.gitignore', '.agents/\n') };

  test('68. before the question it says that git has no copy of them', (t) => {
    const { output } = devloopUpdate(makeInstalled(t, ignoring));
    assert.match(output, /^Note: .*no copy/m);
  });

  test('68. the command it gives brings the new skill into a clone', (t) => {
    const dir = makeInstalled(t, ignoring);
    const { output } = devloopUpdate(dir, '--yes');
    const command = /git add -f [^`\n]+/.exec(output)?.[0];
    assert.ok(command, `no command in: ${output}`);
    mustRun(dir, 'sh', ['-c', command]);
    commit(dir);
    const clone = join(makeFolder(t), 'clone');
    git(dir, 'clone', '-q', dir, clone);
    assert.ok(existsSync(join(clone, '.claude/skills/devloop-discuss/SKILL.md')), 'the new skill does not open in the clone');
  });
});

// --- While it writes --------------------------------------------------------------------

describe('what goes wrong after the question', { concurrency: true }, () => {
  test('69. an AGENTS.md that is edited while the question waits is kept, and nothing else changes', async (t) => {
    const dir = makeInstalled(t);
    const installed = contents(dir);
    const { status, asked, output } = await updateAnswering(dir, 'y', () => write(dir, 'AGENTS.md', 'Our new text.\n'));
    assert.ok(asked, `the user was not asked\n${output}`);
    assert.deepEqual(contents(dir), { ...installed, 'AGENTS.md': 'Our new text.\n' });
    assert.equal(status, NOT_UP_TO_DATE);
  });

  test('70. after a failure halfway, the command it gives puts the project back', async (t) => {
    const dir = makeInstalled(t);
    const installed = contents(dir);
    // The skills come before the guard. Git does not see this change.
    const { status, asked, output } = await updateAnswering(dir, 'y', () => chmodSync(join(dir, '.agents/devloop/guard.mjs'), 0o444));
    assert.ok(asked, `the user was not asked\n${output}`);
    assert.match(output, /^failed: \.agents\/devloop\/guard\.mjs/m);
    assert.equal(installedVersion(dir), '0.0.9');
    assert.notDeepEqual(contents(dir), installed, 'setup: nothing was written before the failure');
    const command = /`(git [^`\n]+)`/.exec(output)?.[1];
    assert.ok(command, `no command in: ${output}`);
    mustRun(dir, 'sh', ['-c', command]);
    assert.deepEqual(contents(dir), installed);
    assert.equal(status, NOT_UP_TO_DATE);
  });
});
