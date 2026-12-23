// What goes to npm works, and nothing goes there by mistake. No test here reaches npm or GitHub:
// "GitHub" is a temporary repository on this machine.
//
// The numbers are the lines of the test plan in issue #7.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('..', import.meta.url));

/**
 * The environment without npm's own variables. `npm publish --dry-run` hands its dry run on in
 * them, and then `npm pack` makes no file and does not say so.
 */
const WITHOUT_NPM = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^npm_/i.test(name)));

function run(cwd, command, args, env = {}) {
  const r = spawnSync(command, args, { cwd, env: { ...WITHOUT_NPM, ...env }, encoding: 'utf8', timeout: 60_000 });
  return { status: r.status, output: `${r.stdout}${r.stderr}` };
}

function mustRun(...args) {
  const r = run(...args);
  assert.equal(r.status, 0, `setup: ${r.output}`);
}

const makeFolder = () => mkdtempSync(join(tmpdir(), 'devloop-package-'));

// --- The package ------------------------------------------------------------------------

describe('the package', () => {
  let folder;
  before(() => {
    folder = makeFolder();
    mustRun(REPO, 'npm', ['pack', '--pack-destination', folder]);
    const [file] = readdirSync(folder);
    mustRun(folder, 'tar', ['-xzf', file]); // into package/, as npm does
  });
  after(() => rmSync(folder, { recursive: true, force: true }));

  test('46. init from the package creates what init from the repository creates', () => {
    const fromRepository = initIn(join(folder, 'a'), REPO);
    const fromPackage = initIn(join(folder, 'b'), join(folder, 'package'));
    assert.ok(Object.keys(fromRepository).length > 0, 'setup: init creates files');
    assert.deepEqual(fromPackage, fromRepository);
  });

  test('47. it holds what init needs, and nothing else', () => {
    assert.deepEqual(readdirSync(join(folder, 'package')).sort(), ['LICENSE', 'README.md', 'cli', 'package', 'package.json']);
  });
});

/** Runs `init` of the devloop at `devloop` in a new project, and returns what is there then. */
function initIn(project, devloop) {
  mkdirSync(join(project, '.git'), { recursive: true }); // enough for init to take it as the root
  run(project, process.execPath, [join(devloop, 'cli/devloop.mjs'), 'init', '--yes']);
  const found = {};
  for (const entry of readdirSync(project, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    if (entry.isSymbolicLink()) found[path.slice(project.length)] = `link to ${readlinkSync(path)}`;
    else if (entry.isFile()) found[path.slice(project.length)] = readFileSync(path, 'utf8');
  }
  return found;
}

// --- The check before publishing ----------------------------------------------------------

const GIT_ENV = {
  GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
};

/**
 * A project on `main`, the same as on its "GitHub". `npm test` in it leaves a note beside it, and
 * passes unless the project has a file `broken`.
 */
function makeReleasable(t) {
  const folder = makeFolder();
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const dir = join(folder, 'project');
  const git = (...args) => mustRun(dir, 'git', args, GIT_ENV);
  mkdirSync(dir);
  mustRun(folder, 'git', ['init', '-q', '--bare', '-b', 'main', 'github.git'], GIT_ENV);
  write(dir, 'package.json', JSON.stringify({ name: 'project', version: '1.0.0', scripts: { test: 'node check.cjs' } }));
  write(dir, 'check.cjs', "const fs = require('fs'); fs.writeFileSync('../tests-ran', ''); process.exit(fs.existsSync('broken') ? 1 : 0);");
  git('init', '-q', '-b', 'main');
  git('remote', 'add', 'origin', '../github.git');
  commit(git, 'first version');
  git('push', '-q', '-u', 'origin', 'main');
  return {
    dir,
    git,
    check: () => run(dir, process.execPath, [join(REPO, 'scripts/before-publish.mjs')], GIT_ENV),
    testsRan: () => existsSync(join(folder, 'tests-ran')),
  };
}

const write = (dir, path, text) => writeFileSync(join(dir, path), text);

function commit(git, message) {
  git('add', '-A');
  git('commit', '-q', '--allow-empty', '-m', message);
}

/** The check stopped, and its words match each of the patterns. */
function assertStopped({ status, output }, ...patterns) {
  assert.match(output, /cannot be published/);
  for (const pattern of patterns) assert.match(output, pattern);
  assert.equal(status, 1);
}

describe('the check before publishing', () => {
  test('48. passes when all is well, and has run the tests', (t) => {
    const { check, testsRan } = makeReleasable(t);
    const { status, output } = check();
    assert.equal(status, 0, output);
    assert.ok(testsRan(), 'the tests ran');
  });

  test('49. stops on another branch', (t) => {
    const { git, check } = makeReleasable(t);
    git('switch', '-q', '-c', 'fix-typo');
    assertStopped(check(), /"fix-typo"/);
  });

  for (const [what, file] of [['a changed file', 'package.json'], ['a new file', 'notes.txt']]) {
    test(`50. stops for ${what}`, (t) => {
      const { dir, check } = makeReleasable(t);
      write(dir, file, '{ "name": "project", "scripts": { "test": "node check.cjs" } }');
      assertStopped(check(), /not committed/);
    });
  }

  test('51. stops for a commit that GitHub does not have', (t) => {
    const { git, check } = makeReleasable(t);
    commit(git, 'not pushed');
    assertStopped(check(), /on GitHub/);
  });

  test('51. stops when GitHub has a commit that was not fetched', (t) => {
    const { dir, git, check } = makeReleasable(t);
    git('clone', '-q', '../github.git', '../other');
    const other = (...args) => mustRun(join(dir, '../other'), 'git', args, GIT_ENV);
    commit(other, 'someone else was faster');
    other('push', '-q');
    assertStopped(check(), /on GitHub/);
  });

  test('52. names every fault at once, before it runs the tests', (t) => {
    const { dir, git, check, testsRan } = makeReleasable(t);
    git('switch', '-q', '-c', 'fix-typo');
    write(dir, 'notes.txt', '');
    assertStopped(check(), /"fix-typo"/, /not committed/);
    assert.ok(!testsRan(), 'the tests did not run');
  });

  test('53. stops when a test fails', (t) => {
    const { dir, git, check } = makeReleasable(t);
    write(dir, 'broken', '');
    commit(git, 'break it');
    git('push', '-q');
    assertStopped(check(), /test/);
  });

  test('54. stops when GitHub cannot be asked', (t) => {
    const { git, check } = makeReleasable(t);
    git('remote', 'set-url', 'origin', '../gone.git');
    assertStopped(check(), /could not ask GitHub/);
  });

  test('55. npm publish runs it', (t) => {
    const { dir, git } = makeReleasable(t);
    cpSync(join(REPO, 'package.json'), join(dir, 'package.json'));
    cpSync(join(REPO, 'scripts'), join(dir, 'scripts'), { recursive: true });
    git('switch', '-q', '-c', 'fix-typo');
    // Twice safe: a dry run, and a registry that is not there.
    const { status, output } = run(dir, 'npm', [
      'publish', '--dry-run', '--registry', 'http://127.0.0.1:9', '--fetch-retries', '0',
    ], GIT_ENV);
    assert.match(output, /cannot be published/);
    assert.notEqual(status, 0);
  });
});
