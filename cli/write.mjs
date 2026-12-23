// Writes what init planned, or nothing: after a failure the project is as it was.
import {
  accessSync, closeSync, constants, lstatSync, mkdirSync, openSync, readFileSync, rmdirSync, symlinkSync, truncateSync,
  unlinkSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * How each type of item is written, next to its way back. `write` fails when the project is not
 * as it was planned for, and calls `written` as soon as there is something to undo.
 */
const WAYS = {
  link: {
    write(path, { to }, written) {
      symlinkSync(to, path);
      written();
    },
    undo: (path) => unlinkSync(path),
  },
  folder: {
    write(path, item, written) {
      mkdirSync(path);
      written();
    },
    // Only if it is empty: someone may have put a file in it since.
    undo: (path) => rmdirSync(path),
  },
  file: {
    write(path, { content }, written) {
      const opened = openSync(path, 'wx');
      // Before the content: writing that can fail too, and leaves a file.
      written();
      try {
        writeFileSync(opened, content);
      } finally {
        closeSync(opened);
      }
    },
    undo: (path) => unlinkSync(path),
  },
  /** Text at the end of a file of the user, whose own text `old` is never written again. */
  addition: {
    write(path, { old, content }, written) {
      const opened = openSync(path, constants.O_RDWR | constants.O_APPEND | constants.O_NOFOLLOW);
      try {
        if (!readFileSync(opened).equals(old)) throw new Error('it was changed after the plan was made');
        // Before the content: writing that can fail too, and leaves a part of it.
        written();
        writeFileSync(opened, content);
      } finally {
        closeSync(opened);
      }
    },
    undo(path, { old, content }) {
      const now = readFileSync(path);
      const added = now.subarray(old.length);
      const isOurs = now.subarray(0, old.length).equals(old) && content.subarray(0, added.length).equals(added);
      if (!isOurs) throw new Error('someone changed it since');
      truncateSync(path, old.length);
    },
  },
};

/**
 * Links come first: only trying tells whether the file system supports them. The files of the
 * user come late, so that most failures happen before they are touched.
 */
const ORDER = { link: 0, folder: 1, file: 1, addition: 2 };
const LAST = 3;
const inOrder = (items) => items.toSorted((a, b) => rank(a) - rank(b));
const rank = (item) => (item.isLast ? LAST : ORDER[item.type]);

/**
 * Writes the items, and the folders they need. After a failure, all that was written is undone.
 * Returns null, or what failed and what could not be undone.
 */
export function writeAll(root, items) {
  const done = [];
  const write = (item) => WAYS[item.type].write(join(root, item.path), item, () => done.push(item));
  let current;
  try {
    for (const item of inOrder(items)) {
      current = item.path;
      for (const parent of parentsOf(item.path)) {
        if (!lookAt(root, parent)?.isDirectory()) write({ type: 'folder', path: parent });
      }
      write(item);
    }
    return null;
  } catch (error) {
    return { path: current, reason: error.message, remaining: undoAll(root, done) };
  }
}

/** Undoes the items, the last first, and returns the paths where that failed. */
function undoAll(root, done) {
  const remaining = [];
  for (const item of done.toReversed()) {
    try {
      WAYS[item.type].undo(join(root, item.path), item);
    } catch {
      remaining.push(item.path);
    }
  }
  return remaining;
}

/** The folders above `path` inside the project, the outermost first. */
export function parentsOf(path) {
  const parent = dirname(path);
  return parent === '.' ? [] : [...parentsOf(parent), parent];
}

/** What is at `path` itself, a link not followed; undefined when there is nothing. */
export const lookAt = (root, path) => lstatSync(join(root, path), { throwIfNoEntry: false });

export function allows(root, path, mode) {
  try {
    accessSync(join(root, path), mode);
    return true;
  } catch {
    return false;
  }
}
