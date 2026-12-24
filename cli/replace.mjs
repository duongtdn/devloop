// Puts what is devloop's in a project to what this version has. What is the project's stays.
import { constants, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CLAUDE_IMPORT, END_MARK, MARK, RULES, devloopItems } from './plan.mjs';
import { nearestFolder } from './project.mjs';
import { allows, lookAt, parentsOf } from './write.mjs';

/** What is devloop's alone, whatever the version. A "*" at the end stands for the rest of a name. */
const OWN_PLACES = ['.agents/skills/devloop-*', '.agents/devloop', '.claude/skills/devloop-*', '.github/workflows/devloop.yml'];

/** Every place that may be written to. */
export const PLACES = [...OWN_PLACES, RULES.path, CLAUDE_IMPORT.path];

/** All that would make replacing unsafe, each as a line for the user. It only reads. */
export function findProblems(root) {
  const items = devloopItems();
  const paths = new Set(items.map((item) => item.path));
  const folders = items.filter((item) => !paths.has(dirname(item.path))).map((item) => nearestFolder(root, item.path).problem);
  // A set, because items in the same folder have the same problem.
  return [...new Set([...folders, problemOfRules(root), problemOfImport(root)].filter(Boolean))];
}

/**
 * What differs between the project at `root` and this version, in the order to apply it. Each
 * change has a `path`, a `kind`: "removed", "added" or "changed", and `isFolder`. It only reads,
 * and is for a project in which `findProblems` finds nothing.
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
  const items = [...wanted.filter((item) => different.has(item.path)), ...changedBlocks(root)];
  return [
    ...removed.map((path) => ({ path, kind: 'removed', isFolder: lookAt(root, path).isDirectory() })),
    ...[...items.filter((item) => !item.isLast), ...items.filter((item) => item.isLast)]
      .map((item) => ({
        path: item.path, kind: lookAt(root, item.path) ? 'changed' : 'added', isFolder: item.type === 'folder', item,
      })),
  ];
}

/** Makes the changes that `findChanges` found. Returns null, or what failed; the rest is not done then. */
export function applyChanges(root, changes) {
  for (const change of changes) {
    try {
      apply(root, change);
    } catch (error) {
      return { path: change.path, reason: error.message };
    }
  }
  return null;
}

function apply(root, { path, item }) {
  const target = join(root, path);
  // A file is written over, so that it keeps its permissions.
  const isWrittenOver = item?.type === 'file' && lookAt(root, path)?.isFile();
  if (!isWrittenOver) remove(root, path);
  if (!item) return;
  mkdirSync(dirname(target), { recursive: true });
  if (item.type === 'folder') mkdirSync(target);
  else if (item.type === 'link') symlinkSync(item.to, target);
  else writeFileSync(target, item.content);
}

/** Removes a link itself: rmSync leaves one whose target is gone, and does not say so. */
function remove(root, path) {
  if (lookAt(root, path)?.isSymbolicLink()) unlinkSync(join(root, path));
  else rmSync(join(root, path), { recursive: true, force: true });
}

// --- Devloop's own files ----------------------------------------------------------------

/** All that is in the places that are devloop's alone, each folder before what is in it. */
const pathsThere = (root) => OWN_PLACES.flatMap((place) => pathsAt(root, place)).flatMap((path) => pathsFrom(root, path));

function pathsAt(root, place) {
  if (!place.endsWith('*')) return [place];
  const folder = dirname(place);
  return namesIn(root, folder).map((name) => `${folder}/${name}`).filter((path) => path.startsWith(place.slice(0, -1)));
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

// --- The blocks in AGENTS.md and CLAUDE.md ------------------------------------------------

function problemOfRules(root) {
  const { path } = RULES;
  const found = lookAt(root, path);
  if (!found) return `${path}: is not there, and holds devloop's rules. Get it back from git.`;
  if (!found.isFile()) return `${path}: is not a file, or is a link, which could lead outside the project. Put a real file there.`;
  return problemOfBlock(root, path);
}

/** Without markers, or as a link, CLAUDE.md is left as it is, so that is not a problem. */
function problemOfImport(root) {
  const { path } = CLAUDE_IMPORT;
  if (!lookAt(root, path)?.isFile()) return null;
  if (!allows(root, path, constants.R_OK)) return problemOfBlock(root, path);
  const text = readFileSync(join(root, path));
  return text.includes(MARK) || text.includes(END_MARK) ? problemOfBlock(root, path) : null;
}

function problemOfBlock(root, path) {
  if (!allows(root, path, constants.R_OK | constants.W_OK)) return `${path}: you cannot read and write it. Change its permissions.`;
  if (findBlock(readFileSync(join(root, path)))) return null;
  return `${path}: must have devloop's part once, between "${MARK} ... -->" and "${END_MARK}". Correct the markers.`;
}

/** The two files with the new block in place of the old one, where that differs. */
function changedBlocks(root) {
  return [RULES, CLAUDE_IMPORT].flatMap(({ path, content }) => {
    if (!lookAt(root, path)?.isFile()) return [];
    // As bytes, so that the text of the project stays exactly as it is.
    const old = readFileSync(join(root, path));
    const place = findBlock(old);
    if (!place) return [];
    const block = content.subarray(...findBlock(content));
    const now = Buffer.concat([old.subarray(0, place[0]), block, old.subarray(place[1])]);
    return now.equals(old) ? [] : [{ type: 'file', path, content: now }];
  });
}

/** Where the block starts and ends in the bytes of `text`, or null unless there is exactly one. */
function findBlock(text) {
  const start = text.indexOf(MARK);
  const end = text.indexOf(END_MARK);
  const isOne = start !== -1 && start < end && start === text.lastIndexOf(MARK) && end === text.lastIndexOf(END_MARK);
  return isOne ? [start, end + END_MARK.length] : null;
}
