#!/usr/bin/env node
// The devloop guard. Once a branch has its test-red commit, its tests are frozen: a later
// commit that touches one must declare that the work went back, and where that was agreed.
//
//   node guard.mjs --base <ref>
//
// Exit code: 0 pass, 1 a test changed undeclared, 2 cannot check. It never passes when it
// could not check.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PASS = 0;
const BLOCKED = 1;
const CANNOT_CHECK = 2;

const PROCESS_FILE = '.agents/process.md';

const HOW_TO_DECLARE = `
These tests are frozen since the test-red commit. If one is wrong, the work goes back: agree
on the change with the user, then commit it on its own with these two trailers:

  Devloop-Phase: test-red
  Devloop-Go-Back: <link to where it was agreed>`;

class CannotCheck extends Error {}

// --- Patterns ---------------------------------------------------------------------------

/** Does `path` match `pattern`? `*` stays inside one folder; `**` is any number of them. */
export function matches(pattern, path) {
  const source = pattern
    .split('/')
    .map((part, i, parts) => {
      const last = i === parts.length - 1;
      if (part === '**') return last ? '.+' : '(?:.+/)?';
      return part.split('*').map(escapeRegExp).join('[^/]*') + (last ? '' : '/');
    })
    .join('');
  return new RegExp(`^${source}$`).test(path);
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Refuses what `matches` would silently never match. */
function checkPattern(pattern) {
  const parts = pattern.split('/');
  const readable =
    !/[?{}[\]!\\]/.test(pattern) &&
    parts.every((part) => part !== '' && part !== '.' && part !== '..') &&
    parts.every((part) => part === '**' || !part.includes('**'));
  if (!readable) {
    throw new CannotCheck(
      `cannot read the pattern "${pattern}" in ${PROCESS_FILE}. Use only * and **, from the ` +
        'root of the repository, one pattern a line.',
    );
  }
}

/** The `tests` list in the header of a process.md, or null when it has none. */
function readPatterns(text) {
  const header = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const lines = header.split(/\r?\n/).filter((line) => !/^\s*(#|$)/.test(line));
  const start = lines.findIndex((line) => /^tests:/.test(line));
  if (start === -1) return null;
  const inline = lines[start].replace(/^tests:/, '').replace(/\s#.*$/, '').trim();
  if (inline !== '' && inline !== '[]') {
    throw new CannotCheck(`cannot read "tests" in ${PROCESS_FILE}. Write one pattern a line, as "  - ...".`);
  }
  const patterns = [];
  for (const line of lines.slice(start + 1)) {
    const item = /^\s*-\s+(?:"([^"]*)"|'([^']*)'|(\S+))\s*(?:#.*)?$/.exec(line);
    if (!item) break;
    patterns.push(item[1] ?? item[2] ?? item[3]);
  }
  return patterns.length ? patterns : null;
}

// --- Git --------------------------------------------------------------------------------

function openRepo() {
  const run = (args, cwd) => {
    try {
      return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 2 ** 28, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      throw new CannotCheck(`git ${args[0]} failed: ${String(error.stderr || error.message).trim()}`);
    }
  };
  const root = run(['rev-parse', '--show-toplevel'], process.cwd()).trimEnd();
  return { root, git: (...args) => run(args, root) };
}

const paths = (output) => output.split('\0').filter(Boolean);

/** The commits `git rev-list` selects, oldest first, with what each declares. */
function commits(git, ...selection) {
  const format = ['%H', '%h', '%P', '%(trailers:key=Devloop-Phase,valueonly)', '%(trailers:key=Devloop-Go-Back,valueonly)'];
  return git('log', '-z', '--reverse', '--topo-order', `--format=${format.join('%x1f')}`, ...selection, '--')
    .split('\0')
    .filter(Boolean)
    .map((record) => {
      const [id, shortId, parents, phase, goBack] = record.split('\x1f').map((field) => field.trim());
      return { id, shortId, parents: parents.split(' ').filter(Boolean), isRed: phase === 'test-red', goBack };
    });
}

/** The commit that froze the tests: the branch's first test-red. */
const firstRed = (git, base) => commits(git, 'HEAD', `^${base}`).find((commit) => commit.isRed);

const declaresGoBack = ({ isRed, goBack }) => isRed && /https?:\/\/\S/.test(goBack);

/** The files that differ between two commits. A rename counts as a deletion and an addition. */
const changedBetween = (git, from, to) => paths(git('diff', '--name-only', '--no-renames', '-z', from, to));

/** The files a commit changed itself. */
function changedIn(git, { id, parents }) {
  if (parents.length === 1) return changedBetween(git, parents[0], id);

  // In a merge, a file is only carried over when one side alone had changed it, and the
  // merge holds that side's version. Anything else is the merge's own change.
  const [ours, theirs] = parents;
  const start = git('merge-base', ours, theirs).trim();
  const byOurs = new Set(changedBetween(git, start, ours));
  const byTheirs = new Set(changedBetween(git, start, theirs));
  const notOurs = new Set(changedBetween(git, ours, id));
  const notTheirs = new Set(changedBetween(git, theirs, id));
  const isCarriedOver = (file) =>
    (!notOurs.has(file) && !byTheirs.has(file)) || (!notTheirs.has(file) && !byOurs.has(file));
  return [...new Set([...notOurs, ...notTheirs])].filter((file) => !isCarriedOver(file));
}

/** Files changed since the last commit, staged or not, and new ones git does not track. */
const uncommitted = (git) => [
  ...paths(git('diff', '--name-only', '--no-renames', '-z', 'HEAD')),
  ...paths(git('ls-files', '--others', '--exclude-standard', '-z')),
];

// --- The check --------------------------------------------------------------------------

/**
 * The patterns of the base branch, so that a branch cannot narrow them to get through. Its
 * own are used only when the base has none: the branch that first installs devloop.
 */
function choosePatterns(git, root, base) {
  const inBase = git('ls-tree', '--name-only', base, '--', PROCESS_FILE) !== '';
  const ofBase = inBase ? readPatterns(git('show', `${base}:${PROCESS_FILE}`)) : null;
  const file = join(root, PROCESS_FILE);
  const ofBranch = existsSync(file) ? readPatterns(readFileSync(file, 'utf8')) : null;
  const patterns = ofBase ?? ofBranch;
  if (!patterns) throw new CannotCheck(`${PROCESS_FILE} has no "tests" patterns.`);
  patterns.forEach(checkPattern);
  if (ofBase && ofBase.join('\n') !== ofBranch?.join('\n')) {
    notice(`this branch changes the "tests" patterns in ${PROCESS_FILE}; those of ${base} are used.`);
  }
  return patterns;
}

function check(base) {
  const { root, git } = openRepo();
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    throw new CannotCheck('this clone lacks part of the history. Fetch all of it: "fetch-depth: 0" in actions/checkout.');
  }
  git('rev-parse', '--verify', '--quiet', `${base}^{commit}`);
  const patterns = choosePatterns(git, root, base);
  const testsIn = (paths) => paths.filter((path) => patterns.some((pattern) => matches(pattern, path)));

  const red = firstRed(git, base);
  if (!red) {
    notice('no test-red commit on this branch, so no test is frozen.');
    return PASS;
  }

  const blocked = [];
  for (const commit of commits(git, 'HEAD', `^${base}`, `^${red.id}`)) {
    if (declaresGoBack(commit)) continue;
    for (const path of testsIn(changedIn(git, commit))) blocked.push(`${commit.shortId} ${path}`);
  }
  for (const path of testsIn(uncommitted(git))) blocked.push(`uncommitted ${path}`);
  if (blocked.length === 0) return PASS;
  for (const line of blocked) console.error(`blocked: ${line}`);
  console.error(HOW_TO_DECLARE);
  return BLOCKED;
}

const notice = (text) => console.log(`notice: ${text}`);

function main(args) {
  try {
    const base = args[0] === '--base' && args[1];
    if (!base) throw new CannotCheck('usage: guard.mjs --base <ref>');
    return check(base);
  } catch (error) {
    // Anything unexpected is "cannot check" too, never a pass and never a block.
    console.error(`cannot check: ${error instanceof CannotCheck ? error.message : error.stack}`);
    return CANNOT_CHECK;
  }
}

// Started, not imported by a test. Real paths, because it may be started through a link.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main(process.argv.slice(2));
}
