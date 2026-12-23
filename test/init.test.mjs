// The contract of `devloop init`: it sets up a project, shows everything before it writes, and
// never loses what was there before.
//
// The numbers are the lines of the test plans: 1 to 17 in issue #3, 18 to 33 in issue #4. Lines
// 14, 15, 22 and 29 take away a right, which does not stop root: run them as an ordinary user.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync,
  renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync,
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
const devloop = (dir, ...args) => devloopWith(ENV, dir, ...args);

function devloopWith(env, dir, ...args) {
  const r = spawnSync(process.execPath, [COMMAND, ...args], {
    cwd: dir, env, encoding: 'utf8', input: 'y\n', timeout: 20_000,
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

const VERSION = JSON.parse(source('package.json')).version;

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
      '.agents/devloop/version': `${VERSION}\n`,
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
    write(dir, '.github/workflows/devloop.yml', 'mine\n');
    write(dir, '.agents/process.md', 'mine\n');
    const { output } = devloop(dir, 'init', '--yes');
    assert.ok(output.includes('problem: .github/workflows/devloop.yml'), `not named in: ${output}`);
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

// --- Files that the project has already ---------------------------------------------------

const RULES = source('package/agents-block.md');
const CLAUDE_LINES = '<!-- devloop:start -->\n@AGENTS.md\n<!-- devloop:end -->\n';

describe('devloop is added to the AGENTS.md and CLAUDE.md of the project', { concurrency: true }, () => {
  for (const [what, old, expected] of [
    ['text', '# Shop\n\nOur rule.\n', `# Shop\n\nOur rule.\n\n${RULES}`],
    ['text with no newline at the end', 'Our rule.', `Our rule.\n\n${RULES}`],
    ['nothing in it', '', RULES],
  ]) {
    test(`18. an AGENTS.md with ${what} keeps it, and gets the rules at the end`, (t) => {
      const dir = makeRepo(t);
      write(dir, 'AGENTS.md', old);
      const { status } = devloop(dir, 'init', '--yes');
      assert.equal(readFileSync(join(dir, 'AGENTS.md'), 'utf8'), expected);
      assert.equal(status, SET_UP);
    });
  }

  test('19. a CLAUDE.md with text keeps it, and gets the import at the end', (t) => {
    const dir = makeRepo(t);
    write(dir, 'CLAUDE.md', 'Our notes.\n');
    const { status } = devloop(dir, 'init', '--yes');
    assert.equal(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), `Our notes.\n\n${CLAUDE_LINES}`);
    assert.equal(status, SET_UP);
  });

  test('20. a CLAUDE.md that imports AGENTS.md already is left as it is', (t) => {
    const dir = makeRepo(t);
    write(dir, 'CLAUDE.md', '# Shop\n\n@AGENTS.md\n');
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.equal(status, SET_UP, output);
    assert.equal(contents(dir)['CLAUDE.md'], '# Shop\n\n@AGENTS.md\n');
    assert.equal(contents(dir)['AGENTS.md'], RULES);
  });

  test('20. a CLAUDE.md that is a link to AGENTS.md is left as it is', (t) => {
    const dir = makeRepo(t);
    write(dir, 'AGENTS.md', 'Our rule.\n');
    link(dir, 'CLAUDE.md', 'AGENTS.md');
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.equal(status, SET_UP, output);
    assert.equal(contents(dir)['CLAUDE.md'], 'link to AGENTS.md');
    assert.equal(contents(dir)['AGENTS.md'], `Our rule.\n\n${RULES}`);
  });

  for (const path of ['AGENTS.md', 'CLAUDE.md']) {
    test(`21. ${path} is a link to a file outside, which is not written to`, (t) => {
      const dir = makeRepo(t);
      const outside = makeFolder(t);
      write(outside, 'shared.md', 'shared\n');
      link(dir, path, join(outside, 'shared.md'));
      const { status, output } = devloop(dir, 'init', '--yes');
      assert.ok(output.includes(`problem: ${path}`), `not named in: ${output}`);
      assert.deepEqual(contents(outside), { 'shared.md': 'shared\n' });
      assert.deepEqual(contents(dir), { [path]: `link to ${outside}/shared.md` });
      assert.equal(status, NOT_SET_UP);
    });
  }

  for (const [what, create] of [
    ['is a folder', (d) => mkdirSync(join(d, 'AGENTS.md'))],
    ['cannot be written', (d) => { write(d, 'AGENTS.md', 'mine\n'); chmodSync(join(d, 'AGENTS.md'), 0o444); }],
    ['cannot be read', (d) => { write(d, 'AGENTS.md', 'mine\n'); chmodSync(join(d, 'AGENTS.md'), 0o222); }],
  ]) {
    test(`22. an AGENTS.md that ${what} is reported before the question`, async (t) => {
      const dir = makeRepo(t);
      create(dir);
      const { status, asked, output } = await initAnswering(dir, 'y');
      assert.ok(output.includes('problem: AGENTS.md'), `not named in: ${output}`);
      assert.equal(asked, false);
      assert.deepEqual(readdirSync(dir).sort(), ['.git', 'AGENTS.md']);
      assert.equal(status, NOT_SET_UP);
    });
  }

  test('23. the plan says that the rules go at the end of the AGENTS.md that is there', (t) => {
    const dir = makeRepo(t);
    write(dir, 'AGENTS.md', 'Our rule.\n');
    const { output } = devloop(dir, 'init');
    assert.match(output, /^ {2}AGENTS\.md {2,}.*at the end/m);
  });
});

// --- Installed already ------------------------------------------------------------------

/** The paths that are named as missing. */
const missingIn = (output) => [...output.matchAll(/^missing: (\S+)/gm)].map(([, path]) => path).sort();

describe('where devloop is installed already, nothing changes', { concurrency: true }, () => {
  for (const [what, prepare] of [
    ['a project that was new', () => {}],
    ['a project with text in both files', (d) => { write(d, 'AGENTS.md', 'Our rule.\n'); write(d, 'CLAUDE.md', 'Our notes.\n'); }],
    ['a project whose CLAUDE.md is a link', (d) => { write(d, 'AGENTS.md', 'Our rule.\n'); link(d, 'CLAUDE.md', 'AGENTS.md'); }],
  ]) {
    test(`24. a second run in ${what} gives the version`, (t) => {
      const dir = makeRepo(t);
      prepare(dir);
      devloop(dir, 'init', '--yes');
      const before = contents(dir);
      const { status, output } = devloop(dir, 'init', '--yes');
      assert.equal(status, SET_UP, output);
      assert.ok(output.includes(VERSION), `no version in: ${output}`);
      assert.deepEqual(missingIn(output), []);
      assert.deepEqual(contents(dir), before);
    });
  }

  for (const [what, remove, expected] of [
    ['a link and the guard', (d) => {
      unlinkSync(join(d, '.claude/skills/devloop-discuss'));
      rmSync(join(d, '.agents/devloop/guard.mjs'));
    }, ['.agents/devloop/guard.mjs', '.claude/skills/devloop-discuss']],
    ['the rules in AGENTS.md', (d) => write(d, 'AGENTS.md', 'Our rule.\n'), ['AGENTS.md']],
  ]) {
    test(`25. ${what} that went missing: named, not created again`, (t) => {
      const dir = makeRepo(t);
      devloop(dir, 'init', '--yes');
      remove(dir);
      const before = contents(dir);
      const { status, output } = devloop(dir, 'init', '--yes');
      assert.deepEqual(missingIn(output), expected, output);
      assert.deepEqual(contents(dir), before);
      assert.equal(status, NOT_SET_UP);
    });
  }

  test('26. another version is installed: both are given, and its parts are not compared', (t) => {
    const dir = makeRepo(t);
    devloop(dir, 'init', '--yes');
    write(dir, '.agents/devloop/version', '0.0.9\n');
    rmSync(join(dir, '.agents/skills/devloop-discuss'), { recursive: true });
    const before = contents(dir);
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.ok(output.includes('0.0.9'), `no 0.0.9 in: ${output}`);
    assert.ok(output.includes(VERSION), `no ${VERSION} in: ${output}`);
    assert.deepEqual(missingIn(output), []);
    assert.deepEqual(contents(dir), before);
    assert.equal(status, SET_UP);
  });

  test('27. the rules without a version, as an interrupted run leaves them, are not added twice', (t) => {
    const dir = makeRepo(t);
    write(dir, 'AGENTS.md', `Our rule.\n\n${RULES}`);
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.ok(output.includes('problem: AGENTS.md'), `not named in: ${output}`);
    assert.deepEqual(contents(dir), { 'AGENTS.md': `Our rule.\n\n${RULES}` });
    assert.equal(status, NOT_SET_UP);
  });
});

describe("a failure leaves the user's own text as it was", { concurrency: true }, () => {
  for (const [what, change, expected] of [
    ['is changed', (d) => write(d, 'AGENTS.md', 'Our rule.\nA new one.\n'), { 'AGENTS.md': 'Our rule.\nA new one.\n' }],
    ['is removed', (d) => rmSync(join(d, 'AGENTS.md')), {}],
  ]) {
    test(`28. an AGENTS.md that ${what} while the question waits stays so`, async (t) => {
      const dir = makeRepo(t);
      write(dir, 'AGENTS.md', 'Our rule.\n');
      const { status, asked, output, after } = await initAnswering(dir, 'y', () => change(dir));
      assert.ok(asked, `the user was not asked\n${output}`);
      assert.match(after, /^failed: .*AGENTS\.md/m);
      assert.deepEqual(contents(dir), expected);
      assert.equal(status, NOT_SET_UP);
    });
  }

  test('29. a failure after the rules were added to AGENTS.md takes them out again', async (t) => {
    const dir = makeRepo(t);
    write(dir, 'AGENTS.md', 'Our rule.');
    write(dir, 'CLAUDE.md', 'Our notes.\n');
    // CLAUDE.md comes after AGENTS.md.
    const { status, asked, output, after } = await initAnswering(dir, 'y', () => chmodSync(join(dir, 'CLAUDE.md'), 0o444));
    assert.ok(asked, `the user was not asked\n${output}`);
    assert.match(after, /^failed: .*CLAUDE\.md/m);
    assert.deepEqual(contents(dir), { 'AGENTS.md': 'Our rule.', 'CLAUDE.md': 'Our notes.\n' });
    assert.equal(status, NOT_SET_UP);
  });
});

// --- Files that git ignores -------------------------------------------------------------

/** What the plan names as ignored: the path, and the line that hides it. */
const ignoredIn = (output) => [...output.matchAll(/^ {2}(\S+) +ignored by (\S+)/gm)].map(([, path, line]) => [path, line]);

describe('files that git ignores are named', { concurrency: true }, () => {
  for (const [pattern, expected] of [
    ['.claude/', [['.claude/skills/devloop-*', '.gitignore:1']]],
    ['.agents/', [
      ['.agents/skills/devloop-*/', '.gitignore:1'],
      ['.agents/devloop/', '.gitignore:1'],
      ['.agents/process.md', '.gitignore:1'],
    ]],
  ]) {
    test(`30. a project that ignores ${pattern} is told so in the plan, and is set up`, (t) => {
      const dir = makeRepo(t);
      write(dir, '.gitignore', `${pattern}\n`);
      assert.deepEqual(ignoredIn(devloop(dir, 'init').output), expected);
      const { status } = devloop(dir, 'init', '--yes');
      assert.ok(existsSync(join(dir, '.claude/skills/devloop-discuss/SKILL.md')), 'it is not set up');
      assert.equal(status, SET_UP);
    });
  }

  test('31. the command it gives commits the ignored links, and a clone has all skills', (t) => {
    const dir = makeRepo(t);
    write(dir, '.gitignore', '.claude/\n');
    const { output } = devloop(dir, 'init', '--yes');
    const command = /git add -f [^`\n]+/.exec(output)?.[0];
    assert.ok(command, `no command in: ${output}`);
    const added = spawnSync('sh', ['-c', command], { cwd: dir, env: ENV, encoding: 'utf8' });
    assert.equal(added.status, 0, `${command}\n${added.stderr}`);
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'chore: install devloop');
    const clone = join(makeFolder(t), 'clone');
    git(dir, 'clone', '-q', dir, clone);
    const opened = SKILLS.filter((name) => existsSync(join(clone, '.claude/skills', name, 'SKILL.md')));
    assert.deepEqual(opened, SKILLS);
  });

  test('32. a project that ignores only its local settings is not warned', (t) => {
    const dir = makeRepo(t);
    write(dir, '.gitignore', '.claude/settings.local.json\n');
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.doesNotMatch(output, /ignore/);
    assert.equal(status, SET_UP);
  });

  test('33. without the git command it is set up, and says that this was not checked', (t) => {
    const dir = makeRepo(t);
    const { status, output } = devloopWith({ ...ENV, PATH: makeFolder(t) }, dir, 'init', '--yes');
    assert.match(output, /not checked/);
    assert.ok(existsSync(join(dir, 'AGENTS.md')), `no AGENTS.md; it printed: ${output}`);
    assert.equal(status, SET_UP);
  });

  test('33. outside a repository it is set up, and says that this was not checked', (t) => {
    const dir = makeFolder(t);
    const { status, output } = devloop(dir, 'init', '--yes');
    assert.match(output, /not checked/);
    assert.ok(existsSync(join(dir, 'AGENTS.md')), `no AGENTS.md; it printed: ${output}`);
    assert.equal(status, SET_UP);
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
