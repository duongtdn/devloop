// What devloop puts in a project, and what of it is there already.
import { constants, readFileSync, readdirSync, readlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allows, lookAt } from './write.mjs';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const source = (path) => readFileSync(join(REPO, path));
const { version, engines } = JSON.parse(source('package.json'));
export { version };
export const OLDEST_NODE = Number(/\d+/.exec(engines.node)[0]);

const VERSION_FILE = '.agents/devloop/version';

// --- Files that devloop shares with the project ------------------------------------------

export const MARK = '<!-- devloop:start';
export const END_MARK = '<!-- devloop:end -->';

/** Devloop's part of the two files that a project may have already, and how to tell it is there. */
export const RULES = {
  path: 'AGENTS.md',
  content: source('package/agents-block.md'),
  what: 'the rules, in a marked block',
  whatAdded: 'the rules, added at the end; your text stays as it is',
  isIn: (root) => readShared(root, 'AGENTS.md').includes(MARK),
};
export const CLAUDE_IMPORT = {
  path: 'CLAUDE.md',
  content: Buffer.from(`${MARK} -->\n@AGENTS.md\n${END_MARK}\n`),
  what: 'one line, so that Claude Code reads AGENTS.md',
  whatAdded: 'one line, added at the end, so that Claude Code reads AGENTS.md',
  // A link to AGENTS.md is that file: the line would make it import itself.
  isIn: (root) => isLinkTo(root, 'CLAUDE.md', 'AGENTS.md') || /^@AGENTS\.md\s*$/m.test(readShared(root, 'CLAUDE.md')),
};

/** The part of the plan for a shared file: create it, add to it, or leave it as it is. */
function planShared(root, shared) {
  const { path, content, what, whatAdded } = shared;
  const part = { shown: path, what, items: [] };
  if (!lookAt(root, path)) return { ...part, items: [file(path, content)] };

  const problem = problemOfShared(root, path);
  if (problem) return { ...part, problem: `${path}: ${problem}` };
  if (shared.isIn(root)) return { ...part, what: 'has what devloop needs already; left as it is' };
  if (!allows(root, path, constants.W_OK)) return { ...part, problem: `${path}: you cannot write to it. Change its permissions.` };

  const old = readFileSync(join(root, path));
  const addition = { type: 'addition', path, old, content: Buffer.concat([gapAfter(old), content]) };
  return { ...part, what: whatAdded, items: [addition] };
}

/** Why init must not touch a shared file that exists, or null. */
function problemOfShared(root, path) {
  if (path === CLAUDE_IMPORT.path && isLinkTo(root, path, RULES.path)) return null;
  const found = lookAt(root, path);
  if (found.isSymbolicLink()) return 'is a link, which could lead outside the project. Put a real file there.';
  if (!found.isFile()) return 'is not a file. Rename it or move it away.';
  if (!allows(root, path, constants.R_OK)) return 'you cannot read it. Change its permissions.';
  if (readShared(root, path).includes(MARK)) {
    return "has devloop's part already, but devloop is not installed. Remove what is between its markers.";
  }
  return null;
}

/** What separates devloop's part from the text before it: an empty line. */
function gapAfter(old) {
  if (old.length === 0) return Buffer.from('');
  return Buffer.from(old.toString().endsWith('\n') ? '\n' : '\n\n');
}

const readShared = (root, path) => readFileSync(join(root, path), 'utf8');

const isLinkTo = (root, path, target) =>
  lookAt(root, path)?.isSymbolicLink() === true && resolve(root, readlinkSync(join(root, path))) === join(root, target);

// --- The parts --------------------------------------------------------------------------

const file = (path, content) => ({ type: 'file', path, content });
const link = (path, to) => ({ type: 'link', path, to });

/** A folder of the package and all that is in it, to be created at `path`. */
function folder(path, from) {
  const inside = readdirSync(join(REPO, from), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? folder(`${path}/${entry.name}`, `${from}/${entry.name}`)
      : file(`${path}/${entry.name}`, source(`${from}/${entry.name}`)),
  );
  return [{ type: 'folder', path }, ...inside];
}

/**
 * What devloop puts in the project at `root`. Each part is one line of the plan that the user
 * sees, with the items it writes: whatever is added here is announced, checked, written and
 * undone. A part that cannot be written has a `problem`.
 */
export const planParts = (root) => [planShared(root, RULES), planShared(root, CLAUDE_IMPORT), ...ownParts()];

/** The parts that are devloop's alone, or that it creates once and leaves to the project. */
function ownParts() {
  const skills = readdirSync(join(REPO, 'package/skills'));
  return [
    {
      shown: '.agents/skills/devloop-*/',
      what: `${skills.length} skills`,
      items: skills.flatMap((name) => folder(`.agents/skills/${name}`, `package/skills/${name}`)),
    },
    {
      shown: '.agents/devloop/',
      what: 'the guard, and the version installed',
      items: [
        file('.agents/devloop/guard.mjs', source('package/guard/guard.mjs')),
        // Last, so that it is there only when all the rest is.
        { ...file(VERSION_FILE, `${version}\n`), isLast: true },
      ],
    },
    {
      shown: '.agents/process.md',
      what: "this project's values; yours to edit",
      isProjects: true,
      items: [file('.agents/process.md', source('package/process.template.md'))],
    },
    {
      shown: '.claude/skills/devloop-*',
      what: `${skills.length} links to the skills, for Claude Code`,
      items: skills.map((name) => link(`.claude/skills/${name}`, `../../.agents/skills/${name}`)),
    },
    {
      shown: '.github/workflows/devloop.yml',
      what: 'runs the guard on pull requests',
      items: [file('.github/workflows/devloop.yml', source('package/ci/devloop.yml'))],
    },
  ];
}

/** What belongs to devloop alone, each folder before what is in it. */
export const devloopItems = () => ownParts().filter((part) => !part.isProjects).flatMap((part) => part.items);

// --- What is installed ------------------------------------------------------------------

/** The version of devloop that is installed at `root`, or null. */
export function installedVersion(root) {
  let text;
  try {
    text = readFileSync(join(root, VERSION_FILE), 'utf8').trim();
  } catch {
    // Nothing there that can be read. If something is in the way, the plan finds it.
    return null;
  }
  return /^\d+\.\d+\.\d+(-[\w.-]+)?$/.test(text) ? text : null;
}

/** The paths that an installation of this version has and the project does not. */
export function findMissing(root) {
  const shared = [RULES, CLAUDE_IMPORT].filter((one) => !isThere(root, one)).map((one) => one.path);
  const own = ownParts().flatMap((part) => part.items).map((item) => item.path).filter((path) => !lookAt(root, path));
  // A folder that is missing stands for all that would be in it.
  return [...shared, ...own.filter((path) => !own.includes(dirname(path)))];
}

function isThere(root, shared) {
  try {
    return shared.isIn(root);
  } catch {
    return false; // It cannot be read, so nobody finds devloop's part in it.
  }
}
