// Puts devloop's files in the project at the current folder back to what `init` creates from
// package/ today. Only for this repository, where package/ changes: npm run sync
// It commits nothing. Why it exists: docs/cli.md.
import { execFileSync } from 'node:child_process';
import {
  cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEVLOOP = fileURLToPath(new URL('../cli/devloop.mjs', import.meta.url));

const project = process.cwd();
const fresh = mkdtempSync(join(tmpdir(), 'devloop-sync-'));
try {
  mkdirSync(join(fresh, '.git')); // so that init takes this folder as the root, wherever it is
  execFileSync(process.execPath, [DEVLOOP, 'init', '--yes'], { cwd: fresh, stdio: ['ignore', 'ignore', 'inherit'] });
  // First, because it fails when devloop is not installed here, and then nothing has changed.
  replaceBlock('AGENTS.md');
  for (const path of devloopPaths(project)) remove(join(project, path));
  for (const path of devloopPaths(fresh)) {
    cpSync(join(fresh, path), join(project, path), { recursive: true, verbatimSymlinks: true });
  }
} finally {
  rmSync(fresh, { recursive: true, force: true });
}

/** Removes a link itself: rmSync leaves one whose target is gone, and does not say so. */
function remove(path) {
  if (lstatSync(path).isSymbolicLink()) unlinkSync(path);
  else rmSync(path, { recursive: true });
}

/** The files and folders in `root` that are devloop's alone. */
function devloopPaths(root) {
  const skills = ['.agents/skills', '.claude/skills'].flatMap((folder) =>
    namesIn(join(root, folder)).filter((name) => name.startsWith('devloop-')).map((name) => `${folder}/${name}`),
  );
  const others = ['.agents/devloop', '.github/workflows/devloop.yml'];
  return [...skills, ...others.filter((path) => existsSync(join(root, path)))];
}

function namesIn(folder) {
  return existsSync(folder) ? readdirSync(folder) : [];
}

/** Puts the new block in place of the old one; the text around it stays. */
function replaceBlock(file) {
  const old = readFileSync(join(project, file), 'utf8');
  const [start, end] = findBlock(old);
  const now = readFileSync(join(fresh, file), 'utf8');
  writeFileSync(join(project, file), old.slice(0, start) + now.slice(...findBlock(now)) + old.slice(end));
}

/** Where the block starts and ends in `text`. */
function findBlock(text) {
  const END = '<!-- devloop:end -->';
  const start = text.indexOf('<!-- devloop:start');
  const end = text.indexOf(END, start);
  if (start === -1 || end === -1) throw new Error('AGENTS.md has no devloop block here. Run init first.');
  return [start, end + END.length];
}
