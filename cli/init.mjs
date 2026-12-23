// `devloop init`: sets up devloop in a project that has none of its files.
// Why it works this way: docs/cli.md.
import {
  accessSync, closeSync, constants, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync,
  rmdirSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const source = (path) => readFileSync(join(REPO, path));
const { version, engines } = JSON.parse(source('package.json'));
const OLDEST_NODE = Number(/\d+/.exec(engines.node)[0]);

const SET_UP = 0;
const NOT_SET_UP = 1;

const CLAUDE_FILE = '<!-- devloop:start -->\n@AGENTS.md\n<!-- devloop:end -->\n';
const NO_REPOSITORY = `
Note: this is not a git repository yet. If your repositories are in folders inside this one,
stop and run init in each of them.`;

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
  const parts = planParts();
  const items = parts.flatMap((part) => part.items);

  const problems = findProblems(root, items);
  if (problems.length > 0) {
    print(`\ndevloop ${version} cannot be set up in ${root}\n`);
    for (const problem of problems) print(`problem: ${problem}`);
    print('\nNothing was created.');
    return NOT_SET_UP;
  }

  print(describePlan(root, parts));
  if (!isRepository) print(NO_REPOSITORY);
  if (!yes) {
    if (!ask) {
      print('\nNothing was created: there is no terminal to ask at. To create these files, run again with --yes.');
      return NOT_SET_UP;
    }
    const answer = await ask('\nNothing is committed. Create these files? [y/N] ');
    if (!isYes(answer)) {
      print('Nothing was created.');
      return NOT_SET_UP;
    }
  }

  const failure = create(root, items);
  if (failure) {
    print(describeFailure(failure));
    return NOT_SET_UP;
  }
  print(whatIsLeft(isRepository));
  return SET_UP;
}

/** Only a clear yes: Enter and the end of the input (null) are not one. */
const isYes = (answer) => /^\s*(y|yes)\s*$/i.test(answer ?? '');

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
 * What devloop puts in a project. Each part is one line of the plan that the user sees, with
 * the items it creates: whatever is added here is announced, checked, written and cleaned up.
 */
function planParts() {
  const skills = readdirSync(join(REPO, 'package/skills'));
  return [
    {
      shown: 'AGENTS.md',
      what: 'the rules, in a marked block',
      items: [file('AGENTS.md', source('package/agents-block.md'))],
    },
    {
      shown: 'CLAUDE.md',
      what: 'one line, so that Claude Code reads AGENTS.md',
      items: [file('CLAUDE.md', CLAUDE_FILE)],
    },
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
        file('.agents/devloop/version', `${version}\n`),
      ],
    },
    {
      shown: '.agents/process.md',
      what: "this project's values; yours to edit",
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

function describePlan(root, parts) {
  const width = Math.max(...parts.map((part) => part.shown.length));
  const lines = parts.map((part) => `  ${part.shown.padEnd(width)}  ${part.what}`);
  return [`\ndevloop ${version} will be set up in ${root}\n`, ...lines].join('\n');
}

/** The folders above `path` inside the project, the outermost first. */
function parentsOf(path) {
  const parent = dirname(path);
  return parent === '.' ? [] : [...parentsOf(parent), parent];
}

function describeFailure({ path, reason, remaining }) {
  const outcome = remaining.length === 0
    ? ['All that init had created is removed again.']
    : ['init created these and could not remove them. Remove them before you run it again:', ...remaining.map((left) => `  ${left}`)];
  return [`\nfailed: ${path}: ${reason}`, ...outcome].join('\n');
}

function whatIsLeft(isRepository) {
  const steps = [
    ...(isRepository ? [] : ['Run `git init`.']),
    'Fill "verify" and "issues" in .agents/process.md.',
    'Review the files and commit them.',
    'On GitHub, make "devloop guard" a required check.',
  ];
  return ['\nDone. What is left for you:', ...steps.map((step, i) => `  ${i + 1}. ${step}`)].join('\n');
}

// --- Problems, before anything is written ------------------------------------------------

/** All that would stop `items` from being created, each as a line for the user. It only reads. */
function findProblems(root, items) {
  // A set, because items in the same folder have the same problem.
  const problems = new Set();
  const node = process.versions.node;
  if (Number.parseInt(node, 10) < OLDEST_NODE) problems.add(`Node ${node}: devloop needs ${OLDEST_NODE} or newer`);

  const created = new Set(items.map((item) => item.path));
  // What is inside a folder that init creates needs no look: the folder itself gets it.
  for (const { path } of items.filter((item) => !created.has(dirname(item.path)))) {
    const { folder: nearest, problem } = nearestFolder(root, path);
    if (problem) {
      problems.add(problem);
      continue;
    }
    if (lookAt(root, path)) problems.add(`${path}: exists already`);
    if (!allows(root, nearest, constants.W_OK)) problems.add(`${nearest}: this folder is not writable`);
  }
  return [...problems];
}

/** The innermost folder above `path` that exists, or the problem that keeps us from it. */
function nearestFolder(root, path) {
  let folder = '.';
  for (const parent of ['.', ...parentsOf(path)]) {
    const found = lookAt(root, parent);
    if (!found) break;
    if (found.isSymbolicLink()) return { problem: `${parent}: is a link, which could lead outside the project` };
    if (!found.isDirectory()) return { problem: `${parent}: is not a folder` };
    if (!allows(root, parent, constants.X_OK)) return { problem: `${parent}: this folder cannot be opened` };
    folder = parent;
  }
  return { folder };
}

/** What is at `path` itself, a link not followed; undefined when there is nothing. */
const lookAt = (root, path) => lstatSync(join(root, path), { throwIfNoEntry: false });

function allows(root, path, mode) {
  try {
    accessSync(join(root, path), mode);
    return true;
  } catch {
    return false;
  }
}

// --- Writing ----------------------------------------------------------------------------

/**
 * Creates the items, or nothing: after a failure, all that it created is removed again.
 * Returns null, or what failed and what could not be removed.
 */
function create(root, items) {
  const created = [];
  let current;
  try {
    for (const item of linksFirst(items)) {
      current = item.path;
      for (const parent of parentsOf(item.path)) {
        if (!lookAt(root, parent)?.isDirectory()) createItem(root, { type: 'folder', path: parent }, created);
      }
      createItem(root, item, created);
    }
    return null;
  } catch (error) {
    return { path: current, reason: error.message, remaining: remove(root, created) };
  }
}

/** Only trying tells whether the file system supports links, so that is tried first. */
const linksFirst = (items) => [
  ...items.filter((item) => item.type === 'link'),
  ...items.filter((item) => item.type !== 'link'),
];

/** Creates one item and adds it to `created`. It fails when something is there already. */
function createItem(root, item, created) {
  const path = join(root, item.path);
  if (item.type === 'link') {
    symlinkSync(item.to, path);
    created.push(item);
  } else if (item.type === 'folder') {
    mkdirSync(path);
    created.push(item);
  } else {
    const opened = openSync(path, 'wx');
    // Before its content is written: that can fail too, and leaves a file.
    created.push(item);
    try {
      writeFileSync(opened, item.content);
    } finally {
      closeSync(opened);
    }
  }
}

/** Removes what was created, the last first, and returns the paths it could not remove. */
function remove(root, created) {
  const remaining = [];
  for (const { type, path } of created.toReversed()) {
    try {
      // A folder is removed only if it is empty: someone may have put a file in it since.
      if (type === 'folder') rmdirSync(join(root, path));
      else unlinkSync(join(root, path));
    } catch {
      remaining.push(path);
    }
  }
  return remaining;
}
