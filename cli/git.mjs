// What git knows about devloop's files. Git is the way back from an update.
import { spawnSync } from 'node:child_process';

/** Why git cannot be asked about the repository at `root`, or null. */
export function whyNoGit(root) {
  const { status, error, stderr } = run(root, ['rev-parse', '--git-dir']);
  if (status === 0) return null;
  return error ? error.message : stderr.trim();
}

/** The files in `places` with changes that are not committed, each with `isNew`. Ignored ones are left out. */
export function findUncommitted(root, places) {
  return namesFrom(root, ['status', '--porcelain', '-z', '--no-renames', '--untracked-files=all', '--', ...places])
    .map((line) => ({ path: line.slice(3), isNew: line.startsWith('??') }));
}

/** Those of `places` with a file that git ignores and does not hold. */
export function findWithoutCopy(root, places) {
  return places.filter((place) =>
    namesFrom(root, ['ls-files', '--others', '--ignored', '--exclude-standard', '-z', '--', place]).length > 0);
}

/** The command that puts `places` back to the last commit, or null when they are as in it. */
export function commandBack(root, places) {
  const having = (isNew) =>
    places.filter((place) => findUncommitted(root, [place]).some((file) => file.isNew === isNew)).map((place) => `'${place}'`);
  const [added, others] = [having(true), having(false)];
  const steps = [
    ...(others.length > 0 ? [`git restore ${others.join(' ')}`] : []),
    ...(added.length > 0 ? [`git clean -fd ${added.join(' ')}`] : []),
  ];
  return steps.join(' && ') || null;
}

function namesFrom(root, args) {
  const { status, error, stdout, stderr } = run(root, args);
  if (status !== 0) throw error ?? new Error(`git ${args[0]}: ${stderr.trim()}`);
  return stdout.split('\0').filter(Boolean);
}

const run = (root, args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
