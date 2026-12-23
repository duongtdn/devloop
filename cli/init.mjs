// `devloop init`: sets up devloop in a project. This file tells the story: it checks, asks and reports.
// Why it works this way: docs/cli.md.
import { constants, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { findIgnored } from './ignored.mjs';
import { OLDEST_NODE, findMissing, installedVersion, planParts, version } from './plan.mjs';
import { allows, lookAt, parentsOf, writeAll } from './write.mjs';

const SET_UP = 0;
const NOT_SET_UP = 1;

const NO_REPOSITORY = `
Note: this is not a git repository yet. If your repositories are in folders inside this one,
stop and run init in each of them.`;
const IGNORED_UNKNOWN = `
Note: whether git ignores some of these files was not checked, because git could not tell.`;
const MISSING_ADVICE = `
Nothing was changed. Get them back from git. If git does not have them because it ignores them,
commit them with "git add -f" where they still exist.`;

/**
 * Sets up devloop in the project that holds `cwd`.
 *
 * - `yes`: go on without asking.
 * - `ask(question)`: resolves to what the user typed, or null at the end of the input. It is
 *   null itself when there is no terminal to ask at.
 * - `print(text)`: shows text to the user.
 *
 * Resolves to the exit code: 0 when devloop is set up, 1 in every other case.
 */
export async function init({ cwd, yes = false, ask = null, print }) {
  const { root, isRepository } = findProject(cwd);
  const installed = installedVersion(root);
  if (installed) return reportInstalled(root, installed, print);

  const parts = planParts(root);
  const items = parts.flatMap((part) => part.items);

  const problems = findProblems(root, parts);
  if (problems.length > 0) {
    print(`\ndevloop ${version} cannot be set up in ${root}\n`);
    for (const problem of problems) print(`problem: ${problem}`);
    print('\nNothing was changed. Solve this and run init again. If an earlier run was cut off, remove what it left.');
    return NOT_SET_UP;
  }

  print(describePlan(root, parts));
  if (!isRepository) print(NO_REPOSITORY);
  const ignored = findIgnored(root, parts);
  if (!ignored) print(IGNORED_UNKNOWN);
  else if (ignored.length > 0) print(describeIgnored(ignored));
  if (!yes) {
    if (!ask) {
      print('\nNothing was changed: there is no terminal to ask at. To go on, run again with --yes.');
      return NOT_SET_UP;
    }
    const answer = await ask('\nNothing is committed. Create or change these files? [y/N] ');
    if (!isYes(answer)) {
      print('Nothing was changed.');
      return NOT_SET_UP;
    }
  }

  const failure = writeAll(root, items);
  if (failure) {
    print(describeFailure(failure));
    return NOT_SET_UP;
  }
  print(whatIsLeft(isRepository, ignored ?? []));
  return SET_UP;
}

/** Only a clear yes: Enter and the end of the input (null) are not one. */
const isYes = (answer) => /^\s*(y|yes)\s*$/i.test(answer ?? '');

/** Devloop is installed already: says so, and names what is missing. It changes nothing. */
function reportInstalled(root, installed, print) {
  if (installed !== version) {
    // Another version may have other parts, so nothing is compared.
    print(`\ndevloop ${installed} is installed in ${root}\nThis is devloop ${version}. init does not update; nothing was changed.`);
    return SET_UP;
  }
  const missing = findMissing(root);
  if (missing.length === 0) {
    print(`\ndevloop ${version} is installed already in ${root}\nNothing was changed.`);
    return SET_UP;
  }
  print(`\ndevloop ${version} is installed in ${root}, but not all of it is there\n`);
  for (const path of missing) print(`missing: ${path}`);
  print(MISSING_ADVICE);
  return NOT_SET_UP;
}

// --- The project ------------------------------------------------------------------------

/** The first folder from `cwd` upwards with a `.git`, or `cwd` when there is none. */
function findProject(cwd) {
  for (let dir = cwd; ; dir = dirname(dir)) {
    // A folder in a repository, a file in a worktree.
    if (existsSync(join(dir, '.git'))) return { root: dir, isRepository: true };
    if (dir === dirname(dir)) return { root: cwd, isRepository: false };
  }
}

// --- The plan ---------------------------------------------------------------------------

function describePlan(root, parts) {
  const width = Math.max(...parts.map((part) => part.shown.length));
  const lines = parts.map((part) => `  ${part.shown.padEnd(width)}  ${part.what}`);
  return [`\ndevloop ${version} will be set up in ${root}\n`, ...lines].join('\n');
}

function describeIgnored(ignored) {
  const width = Math.max(...ignored.map(({ shown }) => shown.length));
  const lines = ignored.map(({ shown, where, pattern }) => `  ${shown.padEnd(width)}  ignored by ${where}  ${pattern}`);
  return ['\nNote: git ignores some of these files, so others who clone the project will not get them:', ...lines].join('\n');
}

function describeFailure({ path, reason, remaining }) {
  const outcome = remaining.length === 0
    ? ['All that init had written is undone.']
    : ['init wrote these and could not undo it. Look at them before you run it again:', ...remaining.map((left) => `  ${left}`)];
  return [`\nfailed: ${path}: ${reason}`, ...outcome].join('\n');
}

function whatIsLeft(isRepository, ignored) {
  const addIgnored = `git add -f ${ignored.map(({ shown }) => shown).join(' ')}`;
  const steps = [
    ...(isRepository ? [] : ['Run `git init`.']),
    'Fill "verify" and "issues" in .agents/process.md.',
    'Review the files and commit them.',
    ...(ignored.length > 0 ? [`For others to get what git ignores, commit it too. At the root of the project: \`${addIgnored}\``] : []),
    'On GitHub, make "devloop guard" a required check.',
  ];
  return ['\nDone. What is left for you:', ...steps.map((step, i) => `  ${i + 1}. ${step}`)].join('\n');
}

// --- Problems, before anything is written ------------------------------------------------

/** All that would stop `parts` from being written, each as a line for the user. It only reads. */
function findProblems(root, parts) {
  // A set, because items in the same folder have the same problem.
  const problems = new Set();
  const node = process.versions.node;
  if (Number.parseInt(node, 10) < OLDEST_NODE) problems.add(`Node ${node}: devloop needs ${OLDEST_NODE} or newer`);

  for (const { problem } of parts) if (problem) problems.add(problem);

  const created = parts.flatMap((part) => part.items).filter((item) => item.type !== 'addition');
  const paths = new Set(created.map((item) => item.path));
  // What is inside a folder that init creates needs no look: the folder itself gets it.
  for (const { path } of created.filter((item) => !paths.has(dirname(item.path)))) {
    const { folder: nearest, problem } = nearestFolder(root, path);
    if (problem) {
      problems.add(problem);
      continue;
    }
    if (lookAt(root, path)) problems.add(`${path}: exists already. Rename it or move it away.`);
    if (!allows(root, nearest, constants.W_OK)) problems.add(`${nearest}: you cannot write in this folder. Change its permissions.`);
  }
  return [...problems];
}

/** The innermost folder above `path` that exists, or the problem that keeps us from it. */
function nearestFolder(root, path) {
  let folder = '.';
  for (const parent of ['.', ...parentsOf(path)]) {
    const found = lookAt(root, parent);
    if (!found) break;
    if (found.isSymbolicLink()) return { problem: `${parent}: is a link, which could lead outside the project. Put a real folder there.` };
    if (!found.isDirectory()) return { problem: `${parent}: is not a folder. Rename it or move it away.` };
    if (!allows(root, parent, constants.X_OK)) return { problem: `${parent}: this folder cannot be opened. Change its permissions.` };
    folder = parent;
  }
  return { folder };
}
