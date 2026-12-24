// Where the project is, and whether a path in it can be reached safely.
import { constants, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { allows, lookAt, parentsOf } from './write.mjs';

/** The first folder from `cwd` upwards with a `.git`, or `cwd` when there is none. */
export function findProject(cwd) {
  for (let dir = cwd; ; dir = dirname(dir)) {
    // A folder in a repository, a file in a worktree.
    if (existsSync(join(dir, '.git'))) return { root: dir, isRepository: true };
    if (dir === dirname(dir)) return { root: cwd, isRepository: false };
  }
}

/** The innermost folder above `path` that exists, or the problem that keeps us from it. */
export function nearestFolder(root, path) {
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
