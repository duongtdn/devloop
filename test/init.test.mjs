// The contract of `devloop init`: it sets up a new project, shows everything before it writes,
// and never touches a file that was there before.
//
// The numbers are the lines of the test plan in issue #3. Lines 14 and 15 take away the right
// to write in a folder, which does not stop root: run the tests as an ordinary user.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync,
  renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { init } from '../cli/init.mjs';
import { matches } from '../package/guard/guard.mjs';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const COMMAND = join(REPO, 'cli/devloop.mjs');
const source = (path) => readFileSync(join(REPO, path), 'utf8');

const SET_UP = 0;
const NOT_SET_UP = 1;

// --- Helpers ----------------------------------------------------------------------------

/** An empty temporary folder, removed after the test. */
function makeFolder(t) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'devloop-init-')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** Nothing from the machine's own git settings may change a result. */
const ENV = {
  PATH: process.env.PATH,
  HOME: '/nonexistent',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@example.com',
  GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@example.com',
};

function git(dir, ...args) {
  const r = spawnSync('git', args, { cwd: dir, env: ENV, encoding: 'utf8' });
  assert.equal(r.status, 0, `setup: git ${args.join(' ')}\n${r.stderr}`);
  return r.stdout.trimEnd();
}

/** An empty git repository in a temporary folder. */
function makeRepo(t) {
  const dir = makeFolder(t);
  git(dir, 'init', '-q', '-b', 'main');
  return dir;
}

function write(dir, path, text) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
}

function link(dir, path, target) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  symlinkSync(target, join(dir, path));
}

/** Runs the real command. It has no terminal; a "y" waits in its input all the same. */
function devloop(dir, ...args) {
  const r = spawnSync(process.execPath, [COMMAND, ...args], {
    cwd: dir, env: ENV, encoding: 'utf8', input: 'y\n', timeout: 20_000,
  });
  return { status: r.status, output: r.stdout + r.stderr };
}

/**
 * Calls `init` with a user who gives `answer`. `whileAsking` is what happens in the project
 * while the question waits. `after` is what was printed after the answer.
 */
async function initAnswering(dir, answer, whileAsking = () => {}) {
  const printed = [];
  let shownBeforeAsking = null;
  const status = await init({
    cwd: dir,
    print: (text) => printed.push(text),
    ask: async () => {
      shownBeforeAsking = printed.length;
      whileAsking();
      return answer;
    },
  });
  return {
    status,
    asked: shownBeforeAsking !== null,
    output: printed.join('\n'),
    after: printed.slice(shownBeforeAsking ?? 0).join('\n'),
  };
}

/** Everything in a folder except `.git`: the text of a file, the target of a link, "folder". */
function contents(dir, prefix = '') {
  const found = {};
  for (const entry of readdirSync(join(dir, prefix), { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (path === '.git') continue;
    if (entry.isSymbolicLink()) found[path] = `link to ${readlinkSync(join(dir, path))}`;
    else if (entry.isDirectory()) Object.assign(found, { [path]: 'folder' }, contents(dir, `${path}/`));
    else found[path] = readFileSync(join(dir, path), 'utf8');
  }
  return found;
}

const SKILLS = [
  'devloop-discuss',
  'devloop-plan-issue',
  'devloop-plan-milestone',
  'devloop-plan-roadmap',
  'devloop-review-milestone',
  'devloop-run-spike',
  'devloop-work-issue',
  'devloop-write-adr',
];

// --- What is set up ---------------------------------------------------------------------

describe('a new project is set up', { concurrency: true }, () => {
  test('1. an empty repository gets every file, with the content of its source', (t) => {
    const dir = makeRepo(t);
    const { status } = devloop(dir, 'init', '--yes');

    const skillsInPackage = Object.entries(contents(join(REPO, 'package/skills')))
      .map(([path, content]) => [`.agents/skills/${path}`, content]);
    assert.deepEqual(contents(dir), {
      'AGENTS.md': source('package/agents-block.md'),
      'CLAUDE.md': '<!-- devloop:start -->\n@AGENTS.md\n<!-- devloop:end -->\n',
      '.agents': 'folder',
      '.agents/devloop': 'folder',
      '.agents/devloop/guard.mjs': source('package/guard/guard.mjs'),
      '.agents/devloop/version': `${JSON.parse(source('package.json')).version}\n`,
      '.agents/process.md': source('package/process.template.md'),
      '.agents/skills': 'folder',
      ...Object.fromEntries(skillsInPackage),
      '.claude': 'folder',
      '.claude/skills': 'folder',
      '.claude/skills/devloop-discuss': 'link to ../../.agents/skills/devloop-discuss',
      '.claude/skills/devloop-plan-issue': 'link to ../../.agents/skills/devloop-plan-issue',
      '.claude/skills/devloop-plan-milestone': 'link to ../../.agents/skills/devloop-plan-milestone',
      '.claude/skills/devloop-plan-roadmap': 'link to ../../.agents/skills/devloop-plan-roadmap',
      '.claude/skills/devloop-review-milestone': 'link to ../../.agents/skills/devloop-review-milestone',
      '.claude/skills/devloop-run-spike': 'link to ../../.agents/skills/devloop-run-spike',
      '.claude/skills/devloop-work-issue': 'link to ../../.agents/skills/devloop-work-issue',
      '.claude/skills/devloop-write-adr': 'link to ../../.agents/skills/devloop-write-adr',
      '.github': 'folder',
      '.github/workflows': 'folder',
      '.github/workflows/devloop.yml': source('package/ci/devloop.yml'),
    });
    assert.equal(status, SET_UP);
  });

  test('2. each skill still opens for Claude Code after the project is moved', (t) => {
    const parent = makeFolder(t);
    mkdirSync(join(parent, 'before/.git'), { recursive: true });
    devloop(join(parent, 'before'), 'init', '--yes');
    renameSync(join(parent, 'before'), join(parent, 'after'));
    const opened = SKILLS.filter((name) => existsSync(join(parent, 'after/.claude/skills', name, 'SKILL.md')));
    assert.deepEqual(opened, SKILLS);
  });

  test('3. the guard that the workflow runs reads process.md and passes', (t) => {
    const dir = makeRepo(t);
    devloop(dir, 'init', '--yes');
    const workflow = join(dir, '.github/workflows/devloop.yml');
    assert.ok(existsSync(workflow), 'the workflow is not there');
    const guard = /run: node (\S+) --base/.exec(readFileSync(workflow, 'utf8'))[1];
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'chore: install devloop');
    const r = spawnSync(process.execPath, [guard, '--base', 'main'], { cwd: dir, env: ENV, encoding: 'utf8' });
    // Without readable patterns in process.md the guard exits with 2, not 0.
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });

  test('4. a workflow and a skill of the project stay beside those of devloop', (t) => {
    const dir = makeRepo(t);
    write(dir, '.github/workflows/ci.yml', 'my workflow\n');
    write(dir, '.agents/skills/mine/SKILL.md', 'my skill\n');
    const { status, output } = devloop(dir, 'init', '--yes');
    const found = contents(dir);
    assert.ok('.github/workflows/devloop.yml' in found, `no .github/workflows/devloop.yml; it printed: ${output}`);
    assert.ok('.agents/skills/devloop-discuss/SKILL.md' in found, `no .agents/skills/devloop-discuss/SKILL.md; it printed: ${output}`);
    assert.equal(found['.github/workflows/ci.yml'], 'my workflow\n');
    assert.equal(found['.agents/skills/mine/SKILL.md'], 'my skill\n');
    assert.equal(status, SET_UP);
  });

  test('5. nothing is committed or staged', (t) => {
    const dir = makeRepo(t);
    write(dir, 'README.md', 'mine\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'first');
    devloop(dir, 'init', '--yes');
    assert.equal(
      git(dir, 'status', '--porcelain'),
      '?? .agents/\n?? .claude/\n?? .github/\n?? AGENTS.md\n?? CLAUDE.md',
    );
    assert.equal(git(dir, 'rev-list', '--count', 'HEAD'), '1');
  });
});

// --- Where ------------------------------------------------------------------------------

describe('devloop is set up at the root of the project', { concurrency: true }, () => {
  test('6. from a subfolder, at the root of the repository', (t) => {
    const dir = makeRepo(t);
    mkdirSync(join(dir, 'src/deep'), { recursive: true });
    const { output } = devloop(join(dir, 'src/deep'), 'init', '--yes');
    assert.ok(existsSync(join(dir, 'AGENTS.md')), `no AGENTS.md; it printed: ${output}`);
    assert.deepEqual(contents(join(dir, 'src')), { deep: 'folder' });
  });

  test('6. in a worktree, at the root of the worktree', (t) => {
    const parent = makeFolder(t);
    const main = join(parent, 'main');
    mkdirSync(main);
    git(main, 'init', '-q', '-b', 'main');
    git(main, 'commit', '-q', '--allow-empty', '-m', 'first');
    git(main, 'worktree', 'add', '-q', '../tree');
    mkdirSync(join(parent, 'tree/src'));
    const { output } = devloop(join(parent, 'tree/src'), 'init', '--yes');
    assert.ok(existsSync(join(parent, 'tree/AGENTS.md')), `no tree/AGENTS.md; it printed: ${output}`);
    assert.deepEqual(contents(join(parent, 'tree/src')), {});
    assert.deepEqual(contents(main), {});
  });

  test('7. outside a repository, in the current folder, and it says so', (t) => {
    const dir = makeFolder(t);
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.ok(existsSync(join(dir, 'AGENTS.md')), `no AGENTS.md; it printed: ${output}`);
    assert.match(output, /^Note: /m);
    assert.ok(output.includes('git init'), `no "git init" in: ${output}`);
    assert.ok(!existsSync(join(dir, '.git')), 'a repository was created');
    assert.equal(status, SET_UP);
  });
});

// --- The question -----------------------------------------------------------------------

describe('nothing is written unless the user says yes', { concurrency: true }, () => {
  for (const answer of ['y', 'Y', 'yes']) {
    test(`8. the answer "${answer}" sets it up`, async (t) => {
      const dir = makeRepo(t);
      const { status, output } = await initAnswering(dir, answer);
      assert.ok(existsSync(join(dir, 'AGENTS.md')), `no AGENTS.md; it printed: ${output}`);
      assert.equal(status, SET_UP);
    });
  }

  for (const [what, answer] of [['Enter', ''], ['"n"', 'n'], ['the end of the input', null]]) {
    test(`8. ${what} writes nothing`, async (t) => {
      const dir = makeRepo(t);
      const { status, asked, output } = await initAnswering(dir, answer);
      assert.ok(asked, `the user was not asked\n${output}`);
      assert.deepEqual(contents(dir), {});
      assert.equal(status, NOT_SET_UP);
    });
  }

  test('9. with no terminal it shows the plan, names --yes and writes nothing', (t) => {
    const dir = makeRepo(t);
    const { status, output } = devloop(dir, 'init');
    assert.ok(output.includes('AGENTS.md'), `no plan in: ${output}`);
    assert.ok(output.includes('--yes'), `no "--yes" in: ${output}`);
    assert.deepEqual(contents(dir), {});
    assert.equal(status, NOT_SET_UP);
  });

  test('10. everything that is created was in the plan', (t) => {
    const dir = makeRepo(t);
    // A line of the plan is a path, two spaces or more, and what it is.
    const plan = [...devloop(dir, 'init').output.matchAll(/^ {2}(\S+) {2,}\S/gm)].map(([, path]) => path);
    devloop(dir, 'init', '--yes');
    const created = Object.entries(contents(dir)).filter(([, content]) => content !== 'folder').map(([path]) => path);
    assert.notDeepEqual(created, [], 'nothing was created');
    const isInPlan = (path) => plan.some((line) => matches(line.endsWith('/') ? `${line}**` : line, path));
    assert.deepEqual(created.filter((path) => !isInPlan(path)), []);
  });
});

// --- Problems found before asking -------------------------------------------------------

describe('a problem stops it before anything is written', { concurrency: true }, () => {
  const existing = [
    ['AGENTS.md', (d) => write(d, 'AGENTS.md', 'mine\n')],
    ['CLAUDE.md', (d) => write(d, 'CLAUDE.md', 'mine\n')],
    ['.agents/skills/devloop-discuss', (d) => write(d, '.agents/skills/devloop-discuss/SKILL.md', 'mine\n')],
    ['.agents/devloop/guard.mjs', (d) => write(d, '.agents/devloop/guard.mjs', 'mine\n')],
    ['.agents/devloop/version', (d) => write(d, '.agents/devloop/version', 'mine\n')],
    ['.agents/process.md', (d) => write(d, '.agents/process.md', 'mine\n')],
    ['.claude/skills/devloop-discuss', (d) => write(d, '.claude/skills/devloop-discuss/SKILL.md', 'mine\n')],
    ['.github/workflows/devloop.yml', (d) => write(d, '.github/workflows/devloop.yml', 'mine\n')],
    ['AGENTS.md', (d) => link(d, 'AGENTS.md', 'nowhere.md'), 'as a broken link'],
    ['.claude/skills/devloop-discuss', (d) => link(d, '.claude/skills/devloop-discuss', 'nowhere'), 'as a broken link'],
  ];
  for (const [path, create, how = ''] of existing) {
    test(`11. ${path} exists ${how}`.trimEnd(), (t) => {
      const dir = makeRepo(t);
      create(dir);
      const before = contents(dir);
      const { status, output } = devloop(dir, 'init', '--yes');
      assert.ok(output.includes(`problem: ${path}`), `not named in: ${output}`);
      assert.deepEqual(contents(dir), before);
      assert.equal(status, NOT_SET_UP);
    });
  }

  test('12. two files that exist are both named', (t) => {
    const dir = makeRepo(t);
    write(dir, 'AGENTS.md', 'mine\n');
    write(dir, '.agents/process.md', 'mine\n');
    const { output } = devloop(dir, 'init', '--yes');
    assert.ok(output.includes('problem: AGENTS.md'), `not named in: ${output}`);
    assert.ok(output.includes('problem: .agents/process.md'), `not named in: ${output}`);
  });

  test('13. a parent folder that is a link is not followed out of the project', (t) => {
    const dir = makeRepo(t);
    const outside = makeFolder(t);
    link(dir, '.claude/skills', outside);
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.ok(output.includes('problem: .claude/skills'), `not named in: ${output}`);
    assert.deepEqual(contents(outside), {});
    assert.deepEqual(contents(dir), { '.claude': 'folder', '.claude/skills': `link to ${outside}` });
    assert.equal(status, NOT_SET_UP);
  });

  test('13. a parent folder that is a file', (t) => {
    const dir = makeRepo(t);
    write(dir, '.github', 'mine\n');
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.ok(output.includes('problem: .github'), `not named in: ${output}`);
    assert.deepEqual(contents(dir), { '.github': 'mine\n' });
    assert.equal(status, NOT_SET_UP);
  });

  test('14. a folder it cannot write in is reported before the question', async (t) => {
    const dir = makeRepo(t);
    mkdirSync(join(dir, '.github'));
    chmodSync(join(dir, '.github'), 0o555);
    const { status, asked, output } = await initAnswering(dir, 'y');
    chmodSync(join(dir, '.github'), 0o755); // so that the test can remove it
    assert.ok(output.includes('problem: .github'), `not named in: ${output}`);
    assert.equal(asked, false);
    assert.deepEqual(contents(dir), { '.github': 'folder' });
    assert.equal(status, NOT_SET_UP);
  });
});

// --- Problems while writing -------------------------------------------------------------

describe('a failure while writing leaves the project as it was', { concurrency: true }, () => {
  test('15. a folder that can no longer be written in', async (t) => {
    const dir = makeRepo(t);
    write(dir, '.github/ci.yml', 'mine\n');
    // These stay writable, so a cleanup that goes too far can remove them.
    write(dir, '.agents/skills/mine/SKILL.md', 'mine\n');
    mkdirSync(join(dir, '.claude/skills'), { recursive: true });
    const before = contents(dir);
    const { status, after } = await initAnswering(dir, 'y', () => chmodSync(join(dir, '.github'), 0o555));
    chmodSync(join(dir, '.github'), 0o755); // so that the test can remove it
    assert.match(after, /^failed: .*\.github\/workflows/m);
    assert.deepEqual(contents(dir), before);
    assert.equal(status, NOT_SET_UP);
  });

  test('16. an AGENTS.md that appears while the question waits is kept', async (t) => {
    const dir = makeRepo(t);
    const { status, after } = await initAnswering(dir, 'y', () => write(dir, 'AGENTS.md', 'mine\n'));
    assert.match(after, /^failed: .*AGENTS\.md/m);
    assert.deepEqual(contents(dir), { 'AGENTS.md': 'mine\n' });
    assert.equal(status, NOT_SET_UP);
  });
});

// --- The arguments ----------------------------------------------------------------------

describe('a wrong command prints the usage and writes nothing', { concurrency: true }, () => {
  for (const [what, args] of [
    ['no command', []],
    ['an unknown command', ['instal']],
    ['an unknown option', ['init', '--force']],
  ]) {
    test(`17. ${what}`, (t) => {
      const dir = makeRepo(t);
      const { status, output } = devloop(dir, ...args);
      assert.match(output, /^usage: /m);
      assert.deepEqual(contents(dir), {});
      assert.equal(status, NOT_SET_UP);
    });
  }
});
