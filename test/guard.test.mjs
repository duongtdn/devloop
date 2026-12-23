// The guard's contract: once a branch has its test-red commit, a change to a test
// must be declared. See the messages' fixed parts and exit codes just below.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { matches } from '../package/guard/guard.mjs';

const GUARD = fileURLToPath(new URL('../package/guard/guard.mjs', import.meta.url));

const PASS = 0;
const BLOCKED = 1;
const CANNOT_CHECK = 2;

const RED = 'Devloop-Phase: test-red';
const GO_BACK = 'Devloop-Go-Back: https://github.com/o/r/issues/12#issuecomment-1';

/** A process.md whose `tests` value is the given lines of YAML. */
const processFile = (tests) => `---\nverify: "npm test"\n\n${tests}\nissues: "o/r"\n---\n\n# Process\n`;
const TESTS_DEFAULT = 'tests:\n  - "**/*.test.js"\n';

/**
 * A git repository in a temporary folder. `main` holds process.md, one source file and
 * two test files; the branch `work` starts there and is checked out.
 */
function makeRepo(t, { process: processText = processFile(TESTS_DEFAULT) } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'devloop-guard-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  // Nothing from the machine's own git settings may change a result.
  const env = {
    PATH: process.env.PATH,
    HOME: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@example.com', GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
    GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@example.com', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z',
  };
  const git = (...args) => {
    const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' });
    assert.equal(r.status, 0, `setup: git ${args.join(' ')}\n${r.stderr}`);
    return r.stdout.trim();
  };
  const repo = {
    dir,
    git,
    write(path, text) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    },
    /** Commits everything in the working tree; each trailer is a line of its own. */
    commit(subject, ...trailers) {
      git('add', '-A');
      git('commit', '-q', '-m', subject, ...(trailers.length ? ['-m', trailers.join('\n')] : []));
      return git('rev-parse', '--short', 'HEAD');
    },
    /** Runs the guard, in `folder` of the repository; `path` is how it is started. */
    guard(base = 'main', folder = '.', path = GUARD) {
      const r = spawnSync(process.execPath, [path, '--base', base], { cwd: join(dir, folder), env, encoding: 'utf8' });
      return { status: r.status, output: r.stdout + r.stderr };
    },
  };
  git('init', '-q', '-b', 'main');
  if (processText !== null) repo.write('.agents/process.md', processText);
  repo.write('src/pause.js', 'v0\n');
  repo.write('src/pause.test.js', 'v0\n');
  repo.write('src/play.test.js', 'v0\n');
  repo.commit('base');
  git('switch', '-q', '-c', 'work');
  return repo;
}

/** The test-red commit: the new version of pause.test.js, declared. */
function commitRed(repo) {
  repo.write('src/pause.test.js', 'red\n');
  return repo.commit('test: pause', RED);
}

const blockedLine = (where, path) => `blocked: ${where} ${path}`;

describe('a change that is allowed passes', { concurrency: true }, () => {
  test('code alone may change after the test commit', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.write('src/pause.js', 'green\n');
    repo.commit('feat: pause');
    assert.equal(repo.guard().status, PASS);
  });

  test('tests may change before the test commit', (t) => {
    const repo = makeRepo(t);
    repo.write('src/play.test.js', 'records what it does today\n');
    repo.commit('test: record play');
    commitRed(repo);
    assert.equal(repo.guard().status, PASS);
  });

  test('a test may change again when the go-back is declared with a link', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.write('src/pause.test.js', 'corrected\n');
    repo.commit('test: correct pause', RED, GO_BACK);
    assert.equal(repo.guard().status, PASS);
  });

  test('a branch with no test commit passes and says that nothing was frozen', (t) => {
    const repo = makeRepo(t);
    repo.write('src/play.test.js', 'changed\n');
    repo.commit('chore: tidy');
    const { status, output } = repo.guard();
    assert.equal(status, PASS);
    assert.match(output, /^notice: /m);
  });

  test('tests changed on main and merged in are not the branch\'s', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.git('switch', '-q', 'main');
    repo.write('src/play.test.js', 'changed on main\n');
    repo.commit('test: play');
    repo.git('switch', '-q', 'work');
    repo.git('merge', '-q', '--no-edit', 'main');
    assert.equal(repo.guard().status, PASS);
  });
});

describe('an undeclared change to a test after the test commit is blocked', { concurrency: true }, () => {
  const changes = [
    ['changed', 'src/play.test.js', (r) => r.write('src/play.test.js', 'loosened\n')],
    ['added', 'src/new.test.js', (r) => r.write('src/new.test.js', 'new\n')],
    ['deleted', 'src/play.test.js', (r) => r.git('rm', '-q', 'src/play.test.js')],
    ['renamed to a name that is not a test', 'src/play.test.js', (r) => r.git('mv', 'src/play.test.js', 'src/play.old.js')],
  ];
  for (const [what, path, change] of changes) {
    test(`a test ${what}`, (t) => {
      const repo = makeRepo(t);
      commitRed(repo);
      change(repo);
      const commit = repo.commit('feat: pause');
      const { status, output } = repo.guard();
      assert.equal(status, BLOCKED);
      assert.ok(output.includes(blockedLine(commit, path)), output);
    });
  }

  const halfDeclared = [
    ['the phase without a go-back', [RED]],
    ['a go-back without the phase', [GO_BACK]],
    ['a go-back without a link', [RED, 'Devloop-Go-Back: the test was wrong']],
  ];
  for (const [what, trailers] of halfDeclared) {
    test(`a change that declares ${what}`, (t) => {
      const repo = makeRepo(t);
      commitRed(repo);
      repo.write('src/pause.test.js', 'corrected\n');
      repo.commit('test: correct pause', ...trailers);
      assert.equal(repo.guard().status, BLOCKED);
    });
  }

  test('a change that follows a declared go-back', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.write('src/pause.test.js', 'corrected\n');
    repo.commit('test: correct pause', RED, GO_BACK);
    repo.write('src/pause.test.js', 'loosened\n');
    repo.commit('feat: pause');
    assert.equal(repo.guard().status, BLOCKED);
  });

  const uncommitted = [
    ['not staged', 'src/play.test.js', (r) => r.write('src/play.test.js', 'loosened\n')],
    ['staged', 'src/play.test.js', (r) => { r.write('src/play.test.js', 'loosened\n'); r.git('add', '-A'); }],
    ['in a new file git does not track', 'src/new.test.js', (r) => r.write('src/new.test.js', 'new\n')],
  ];
  for (const [what, path, change] of uncommitted) {
    test(`a change that is not committed, ${what}`, (t) => {
      const repo = makeRepo(t);
      commitRed(repo);
      change(repo);
      const { status, output } = repo.guard();
      assert.equal(status, BLOCKED);
      assert.ok(output.includes(blockedLine('uncommitted', path)), output);
    });
  }

  test('a change to a test that the branch took out of the patterns', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.write('.agents/process.md', processFile('tests:\n  - "e2e/**"\n'));
    repo.commit('chore: patterns');
    repo.write('src/pause.test.js', 'loosened\n');
    repo.commit('feat: pause');
    const { status, output } = repo.guard();
    assert.equal(status, BLOCKED);
    assert.match(output, /^notice: /m);
  });

  test('a change on the branch that first installs devloop', (t) => {
    const repo = makeRepo(t, { process: null });
    repo.write('.agents/process.md', processFile(TESTS_DEFAULT));
    repo.commit('chore: install devloop');
    commitRed(repo);
    repo.write('src/pause.test.js', 'loosened\n');
    repo.commit('feat: pause');
    assert.equal(repo.guard().status, BLOCKED);
  });

  test('a change made inside a merge commit', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.git('switch', '-q', 'main');
    repo.write('src/other.js', 'from main\n');
    repo.commit('feat: other');
    repo.git('switch', '-q', 'work');
    repo.git('merge', '-q', '--no-commit', '--no-ff', 'main');
    repo.write('src/play.test.js', 'loosened\n');
    const merge = repo.commit('merge main');
    const { status, output } = repo.guard();
    assert.equal(status, BLOCKED);
    assert.ok(output.includes(blockedLine(merge, 'src/play.test.js')), output);
  });

  test('a merge that puts a test back to the old version main still has', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.git('switch', '-q', 'main');
    repo.write('src/other.js', 'from main\n');
    repo.commit('feat: other');
    repo.git('switch', '-q', 'work');
    repo.git('merge', '-q', '--no-commit', '--no-ff', 'main');
    repo.git('checkout', '-q', 'main', '--', 'src/pause.test.js');
    const merge = repo.commit('merge main');
    const { status, output } = repo.guard();
    assert.equal(status, BLOCKED);
    assert.ok(output.includes(blockedLine(merge, 'src/pause.test.js')), output);
  });

  test('a merge that leaves out a change main made to a test', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.git('switch', '-q', 'main');
    repo.write('src/play.test.js', 'changed on main\n');
    repo.commit('test: play');
    repo.git('switch', '-q', 'work');
    repo.git('merge', '-q', '--no-commit', '--no-ff', 'main');
    repo.write('src/play.test.js', 'v0\n');
    const merge = repo.commit('merge main');
    const { status, output } = repo.guard();
    assert.equal(status, BLOCKED);
    assert.ok(output.includes(blockedLine(merge, 'src/play.test.js')), output);
  });

  test('a test whose name has a space and Vietnamese letters, named as it is', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.write('src/tạm dừng.test.js', 'new\n');
    const commit = repo.commit('feat: pause');
    const { status, output } = repo.guard();
    assert.equal(status, BLOCKED);
    assert.ok(output.includes(blockedLine(commit, 'src/tạm dừng.test.js')), output);
  });

  test('every change is listed, with the trailer that would declare it', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.write('src/pause.test.js', 'loosened\n');
    const first = repo.commit('feat: pause');
    repo.write('src/play.test.js', 'loosened\n');
    const second = repo.commit('feat: play');
    const { status, output } = repo.guard();
    assert.equal(status, BLOCKED);
    assert.ok(output.includes(blockedLine(first, 'src/pause.test.js')), output);
    assert.ok(output.includes(blockedLine(second, 'src/play.test.js')), output);
    assert.ok(output.includes('Devloop-Go-Back:'), output);
  });
});

describe('it checks the same when it is started through a link', { concurrency: true }, () => {
  const starts = [
    ['to its file', GUARD, 'guard.mjs'],
    ['to the folder it is in', dirname(GUARD), 'folder/guard.mjs'],
  ];
  for (const [what, target, path] of starts) {
    test(`a link ${what}`, (t) => {
      const repo = makeRepo(t);
      const links = mkdtempSync(join(tmpdir(), 'devloop-guard-links-'));
      t.after(() => rmSync(links, { recursive: true, force: true }));
      symlinkSync(target, join(links, path.split('/')[0]));
      commitRed(repo);
      repo.write('src/play.test.js', 'loosened\n');
      const commit = repo.commit('feat: pause');
      const { status, output } = repo.guard('main', '.', join(links, path));
      assert.equal(status, BLOCKED);
      assert.ok(output.includes(blockedLine(commit, 'src/play.test.js')), output);
    });
  }
});

describe('what cannot be checked never passes', { concurrency: true }, () => {
  const unreadable = [
    ['no tests value', ''],
    ['an empty tests value', 'tests: []\n'],
    ['a pattern it does not support', 'tests:\n  - "**/*.{test,spec}.js"\n'],
  ];
  for (const [what, tests] of unreadable) {
    test(`${what} in process.md`, (t) => {
      const repo = makeRepo(t, { process: processFile(tests) });
      commitRed(repo);
      assert.equal(repo.guard().status, CANNOT_CHECK);
    });
  }

  test('a clone without the whole history, as CI makes by default', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    repo.write('src/pause.test.js', 'loosened\n');
    repo.commit('feat: pause');
    repo.git('clone', '-q', '--depth', '1', '--no-single-branch', `file://${repo.dir}`, 'shallow');
    assert.equal(repo.guard('origin/main', 'shallow').status, CANNOT_CHECK);
  });

  test('a base that does not exist', (t) => {
    const repo = makeRepo(t);
    commitRed(repo);
    assert.equal(repo.guard('origin/nowhere').status, CANNOT_CHECK);
  });
});

describe('patterns', () => {
  const cases = [
    ['**/*.test.*', 'a.test.ts', true],
    ['**/*.test.*', 'x/y/a.test.ts', true],
    ['**/*.test.*', 'atest.ts', false],
    ['e2e/**', 'e2e/x/y.ts', true],
    ['e2e/**', 'src/e2e/x.ts', false],
    ['test/*.js', 'test/a.js', true],
    ['test/*.js', 'test/x/a.js', false],
  ];
  for (const [pattern, path, expected] of cases) {
    test(`${pattern} ${expected ? 'takes' : 'does not take'} ${path}`, () => {
      assert.equal(matches(pattern, path), expected);
    });
  }
});
