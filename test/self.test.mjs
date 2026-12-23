// devloop is installed in its own repository. What is installed must be what `init` creates from
// package/ today, and `npm run sync` makes it so again.
//
// The numbers are the lines of the test plan in issue #6.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('..', import.meta.url));

/** A temporary project, with the text of its AGENTS.md, in which `init` has run. */
function makeInstalled(t, agentsText = '') {
  const dir = mkdtempSync(join(tmpdir(), 'devloop-self-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, '.git')); // enough for init to take this folder as the root
  write(dir, 'AGENTS.md', agentsText);
  const r = run(dir, 'cli/devloop.mjs', 'init', '--yes');
  assert.equal(r.status, 0, `setup: ${r.stdout}${r.stderr}`);
  return dir;
}

/** Runs a script of this repository in the project `dir`. */
const run = (dir, script, ...args) =>
  spawnSync(process.execPath, [join(REPO, script), ...args], { cwd: dir, encoding: 'utf8', timeout: 20_000 });

function write(dir, path, text) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
}

const read = (dir, path) => readFileSync(join(dir, path), 'utf8');

/** What is at `path` and below: the text of a file, the target of a link. */
function contents(dir, path) {
  if (!existsSync(join(dir, path))) return {};
  const found = {};
  for (const entry of readdirSync(join(dir, path), { withFileTypes: true })) {
    const inside = `${path}/${entry.name}`;
    if (entry.isSymbolicLink()) found[inside] = `link to ${readlinkSync(join(dir, inside))}`;
    else if (entry.isDirectory()) Object.assign(found, contents(dir, inside));
    else found[inside] = read(dir, inside);
  }
  return found;
}

/** The files that belong to devloop alone. */
function devloopFiles(dir) {
  const isDevloops = /^(\.agents\/skills\/devloop-|\.agents\/devloop\/|\.claude\/skills\/devloop-|\.github\/workflows\/devloop\.yml$)/;
  const all = { ...contents(dir, '.agents'), ...contents(dir, '.claude'), ...contents(dir, '.github') };
  return Object.fromEntries(Object.entries(all).filter(([path]) => isDevloops.test(path)));
}

/** The paths that are missing, extra or different. */
function differences(actual, expected) {
  const paths = [...new Set([...Object.keys(actual), ...Object.keys(expected)])];
  return paths.filter((path) => actual[path] !== expected[path]).sort();
}

test('34. the files installed here are the ones that init creates; if not, run "npm run sync"', (t) => {
  const fresh = devloopFiles(makeInstalled(t));
  assert.notDeepEqual(fresh, {}, 'setup: init created nothing');
  assert.deepEqual(differences(devloopFiles(REPO), fresh), []);
});

test('35. the block in AGENTS.md is the one in package/; if not, run "npm run sync"', () => {
  const block = /<!-- devloop:start[\s\S]*<!-- devloop:end -->\n/.exec(read(REPO, 'AGENTS.md'))?.[0];
  assert.equal(block, read(REPO, 'package/agents-block.md'));
});

test('36. sync puts back what is devloop\'s, and leaves what is the project\'s', (t) => {
  const dir = makeInstalled(t, 'Our rule.\n');
  write(dir, 'AGENTS.md', `${read(dir, 'AGENTS.md')}\nOur last rule.\n`);
  write(dir, '.agents/process.md', 'our values\n');
  write(dir, '.agents/skills/mine/SKILL.md', 'our skill\n');
  write(dir, '.claude/skills/ours/SKILL.md', 'our other skill\n');
  write(dir, '.github/workflows/ci.yml', 'our workflow\n');
  const everything = () => ({
    'AGENTS.md': read(dir, 'AGENTS.md'),
    'CLAUDE.md': read(dir, 'CLAUDE.md'),
    ...contents(dir, '.agents'), ...contents(dir, '.claude'), ...contents(dir, '.github'),
  });
  const expected = everything();

  write(dir, '.agents/skills/devloop-discuss/SKILL.md', 'old text\n');
  rmSync(join(dir, '.agents/devloop/guard.mjs'));
  write(dir, '.agents/skills/devloop-gone/SKILL.md', 'a skill that package/ no longer has\n');
  symlinkSync('../../.agents/skills/devloop-gone', join(dir, '.claude/skills/devloop-gone'));
  write(dir, 'AGENTS.md', read(dir, 'AGENTS.md').replace('That comes before speed.', 'Old text.'));
  const { status } = run(dir, 'scripts/sync.mjs');

  assert.deepEqual(differences(everything(), expected), []);
  assert.equal(status, 0);
});
