// `devloop update`: moves an installed devloop to this version. This file tells the story: it
// checks, asks and reports. Why it works this way: docs/cli.md.
import { isDeepStrictEqual } from 'node:util';
import { isAgreed } from './consent.mjs';
import { commandBack, findUncommitted, findWithoutCopy, whyNoGit } from './git.mjs';
import { installedVersion, version } from './plan.mjs';
import { findProject } from './project.mjs';
import { PLACES, applyChanges, findChanges, findProblems } from './replace.mjs';
import { isNewer } from './versions.mjs';

const UP_TO_DATE = 0;
const NOT_UP_TO_DATE = 1;

/**
 * Moves the devloop in the project that holds `cwd` to this version. It takes the same as `init`.
 *
 * Resolves to the exit code: 0 when the project has this version at the end, 1 in every other case.
 */
export async function update({ cwd, yes = false, ask = null, print }) {
  const { root, isRepository } = findProject(cwd);
  const installed = installedVersion(root);

  const obstacle = findObstacle(root, isRepository, installed);
  if (obstacle) {
    print(`\n${obstacle}\nNothing was changed.`);
    return NOT_UP_TO_DATE;
  }

  const plan = makePlan(root);
  if (plan.problems.length > 0) {
    print(`\ndevloop ${installed} cannot be updated in ${root}\n`);
    for (const problem of plan.problems) print(`problem: ${problem}`);
    print('\nNothing was changed. Solve this and run update again.');
    return NOT_UP_TO_DATE;
  }
  if (plan.changes.length === 0) {
    print(`\ndevloop ${version} is up to date in ${root}\nNothing was changed.`);
    return UP_TO_DATE;
  }

  print(describePlan(root, installed, plan.changes));
  const withoutCopy = findWithoutCopy(root, PLACES);
  if (withoutCopy.length > 0) print(describeWithoutCopy(withoutCopy));
  if (!(await isAgreed({ yes, ask, print }, 'Nothing is committed. Make these changes?'))) return NOT_UP_TO_DATE;

  // Only what the user agreed to: the project may have changed while the question waited.
  if (!isDeepStrictEqual(makePlan(root), plan)) {
    print("\nNothing was changed: devloop's files or the text around them changed since the question. Run update again.");
    return NOT_UP_TO_DATE;
  }

  const failure = applyChanges(root, plan.changes);
  if (failure) {
    print(describeFailure(failure, commandBack(root, PLACES)));
    return NOT_UP_TO_DATE;
  }
  // Again, because a new file can be hidden too.
  print(whatIsLeft(findWithoutCopy(root, PLACES)));
  return UP_TO_DATE;
}

/** Why there is nothing to update here, or no safe way to do it; or null. */
function findObstacle(root, isRepository, installed) {
  if (!installed) return `devloop is not installed in ${root}. To set it up, run init.`;
  if (isNewer(installed, version)) return `devloop ${installed} is installed in ${root}, and is newer than this one, ${version}.`;
  if (!isRepository) return `${root} is not in a git repository, so there would be no way back from an update.`;
  const reason = whyNoGit(root);
  return reason && `git does not work here, so there would be no way back from an update: ${reason}`;
}

/** The changes to make, or the problems that are in the way. It only reads. */
function makePlan(root) {
  const problems = findProblems(root);
  if (problems.length > 0) return { problems, changes: [] };
  const changes = findChanges(root);
  if (changes.length === 0) return { problems, changes };
  const uncommitted = findUncommitted(root, PLACES).map(({ path }) => `${path}: has changes that are not committed. Commit them or put them away.`);
  return { problems: uncommitted, changes };
}

// --- What the user sees -----------------------------------------------------------------

function describePlan(root, installed, changes) {
  const title = installed === version
    ? `devloop ${version} is installed in ${root}, but not all of it is as it should be`
    : `devloop ${installed} in ${root} will be updated to ${version}`;
  const paths = new Set(changes.map(({ path }) => path));
  // A folder stands for all that is in it.
  const shown = changes.filter(({ path }) => !paths.has(path.slice(0, path.lastIndexOf('/'))));
  const lines = ['added', 'changed', 'removed'].flatMap((kind) =>
    shown.filter((change) => change.kind === kind).map(({ path, isFolder }) => `  ${kind.padEnd(7)}  ${path}${isFolder ? '/' : ''}`));
  return [`\n${title}\n`, ...lines].join('\n');
}

function describeWithoutCopy(places) {
  return ['\nNote: git ignores these and has no copy of them, so what someone changed there would be lost:', ...places.map((place) => `  ${place}`)].join('\n');
}

function describeFailure({ path, reason }, command) {
  const wayBack = command
    ? `The update is not complete. To go back, at the root of the project:\n  \`${command}\``
    : 'Git sees no change. Solve this and run update again.';
  return `\nfailed: ${path}: ${reason}\n${wayBack}`;
}

function whatIsLeft(withoutCopy) {
  const steps = [
    'Look at the changes with `git status` and `git diff`, and commit them.',
    ...(withoutCopy.length > 0 ? [`For others to get what git ignores, commit it too. At the root of the project: \`git add -f ${withoutCopy.join(' ')}\``] : []),
  ];
  return [`\nDone: devloop is ${version} now. What is left for you:`, ...steps.map((step, i) => `  ${i + 1}. ${step}`)].join('\n');
}
