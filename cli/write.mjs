// Writes what init planned, or nothing: after a failure the project is as it was.
import { closeSync, lstatSync, mkdirSync, openSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * How each type of item is written, next to its way back. `write` fails when something is there
 * already, and calls `written` as soon as there is something to undo.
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
};

/**
 * Writes the items, and the folders they need. After a failure, all that was written is undone.
 * Returns null, or what failed and what could not be undone.
 */
export function writeAll(root, items) {
  const done = [];
  const write = (item) => WAYS[item.type].write(join(root, item.path), item, () => done.push(item));
  let current;
  try {
    for (const item of linksFirst(items)) {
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

/** Only trying tells whether the file system supports links, so that is tried first. */
const linksFirst = (items) => [
  ...items.filter((item) => item.type === 'link'),
  ...items.filter((item) => item.type !== 'link'),
];

/** The folders above `path` inside the project, the outermost first. */
export function parentsOf(path) {
  const parent = dirname(path);
  return parent === '.' ? [] : [...parentsOf(parent), parent];
}

/** What is at `path` itself, a link not followed; undefined when there is nothing. */
export const lookAt = (root, path) => lstatSync(join(root, path), { throwIfNoEntry: false });
