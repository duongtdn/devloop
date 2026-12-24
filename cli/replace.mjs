// Puts what is devloop's in a project to what this version has. What is the project's stays.
import { mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { RULES, devloopItems } from './plan.mjs';
import { lookAt, parentsOf } from './write.mjs';

/**
 * What differs between the project at `root` and this version, in the order to apply it. Each
 * change has a `path` and a `kind`: "removed", "added" or "changed". It only reads. It throws
 * when AGENTS.md has no devloop block.
 */
export function findChanges(root) {
  const wanted = devloopItems();
  const wantedPaths = new Set(wanted.flatMap(({ path }) => [...parentsOf(path), path]));
  // What is inside a folder goes before the folder.
  const removed = pathsThere(root).filter((path) => !wantedPaths.has(path)).toReversed();

  const different = new Set();
  for (const item of wanted) {
    // What is in a folder that is made anew is made anew too.
    if (different.has(dirname(item.path)) || !isAsWanted(root, item)) different.add(item.path);
  }
  const items = [...wanted.filter((item) => different.has(item.path)), ...changedBlock(root)];
  return [
    ...removed.map((path) => ({ path, kind: 'removed' })),
    ...[...items.filter((item) => !item.isLast), ...items.filter((item) => item.isLast)]
      .map((item) => ({ path: item.path, kind: lookAt(root, item.path) ? 'changed' : 'added', item })),
  ];
}

/** Makes the changes that `findChanges` found. */
export function applyChanges(root, changes) {
  for (const { path, item } of changes) {
    const target = join(root, path);
    // A file is written over, so that it keeps its permissions.
    const isWrittenOver = item?.type === 'block' || (item?.type === 'file' && lookAt(root, path)?.isFile());
    if (!isWrittenOver) remove(root, path);
    if (!item) continue;
    mkdirSync(dirname(target), { recursive: true });
    if (item.type === 'folder') mkdirSync(target);
    else if (item.type === 'link') symlinkSync(item.to, target);
    else writeFileSync(target, item.content);
  }
}

/** Removes a link itself: rmSync leaves one whose target is gone, and does not say so. */
function remove(root, path) {
  if (lookAt(root, path)?.isSymbolicLink()) unlinkSync(join(root, path));
  else rmSync(join(root, path), { recursive: true, force: true });
}

// --- Devloop's own files ----------------------------------------------------------------

/** All that is in the places that are devloop's, each folder before what is in it. */
function pathsThere(root) {
  const skills = ['.agents/skills', '.claude/skills'].flatMap((folder) =>
    namesIn(root, folder).filter((name) => name.startsWith('devloop-')).map((name) => `${folder}/${name}`),
  );
  return [...skills, '.agents/devloop', '.github/workflows/devloop.yml'].flatMap((path) => pathsFrom(root, path));
}

/** `path`, if something is there, and all that is below it. Links are not followed. */
function pathsFrom(root, path) {
  const found = lookAt(root, path);
  if (!found) return [];
  if (!found.isDirectory()) return [path];
  return [path, ...namesIn(root, path).flatMap((name) => pathsFrom(root, `${path}/${name}`))];
}

const namesIn = (root, folder) => (lookAt(root, folder) ? readdirSync(join(root, folder)) : []);

function isAsWanted(root, { type, path, to, content }) {
  const found = lookAt(root, path);
  if (!found) return false;
  if (type === 'folder') return found.isDirectory();
  if (type === 'link') return found.isSymbolicLink() && readlinkSync(join(root, path)) === to;
  return found.isFile() && readFileSync(join(root, path)).equals(Buffer.from(content));
}

// --- The block in AGENTS.md ---------------------------------------------------------------

/** AGENTS.md with the new block in place of the old one, or nothing when it is the same. */
function changedBlock(root) {
  const { path } = RULES;
  // As bytes, so that the text of the project stays exactly as it is.
  const old = readFileSync(join(root, path));
  const [start, end] = findBlock(old);
  const block = RULES.content.subarray(...findBlock(RULES.content));
  const now = Buffer.concat([old.subarray(0, start), block, old.subarray(end)]);
  return now.equals(old) ? [] : [{ type: 'block', path, content: now }];
}

/** Where the block starts and ends in the bytes of `text`. */
function findBlock(text) {
  const END = '<!-- devloop:end -->';
  const start = text.indexOf('<!-- devloop:start');
  const end = text.indexOf(END, start);
  if (start === -1 || end === -1) throw new Error('AGENTS.md has no devloop block here. Run init first.');
  return [start, end + END.length];
}
