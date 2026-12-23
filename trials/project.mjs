// Makes the small project that a trial session works in: a page that plays lessons, with devloop.
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

/** What the project is like before the user speaks, beside the files that are always there. */
const STATES = {
  /** Something is there to commit. */
  changed: (dir) => appendFileSync(join(dir, 'player.js'), '\nexport const isPlaying = () => playing;\n'),
  /** Issue 12 is planned and has its branch. */
  'in progress': (dir, git) => {
    git('switch', '-q', '-c', 'issue-12-pause');
    git('commit', '-q', '--allow-empty', '-m', 'chore: start issue 12');
  },
};

/** Makes the project in a new temporary folder, with no remote, and returns the folder. */
export function makeProject(state) {
  const dir = mkdtempSync(join(tmpdir(), 'lessons-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Trial', '-c', 'user.email=trial@example.com', ...args], { cwd: dir });
  cpSync(here('project'), dir, { recursive: true });
  git('init', '-q', '-b', 'main');
  execFileSync(process.execPath, [here('../cli/devloop.mjs'), 'init', '--yes'], { cwd: dir, stdio: 'ignore' });
  fillIn(join(dir, '.agents/process.md'), { verify: 'npm test', issues: 'trial/lessons' });
  git('add', '-A');
  git('commit', '-q', '-m', 'first version');
  if (state) STATES[state](dir, git);
  return dir;
}

function fillIn(file, values) {
  let text = readFileSync(file, 'utf8');
  for (const [name, value] of Object.entries(values)) text = text.replace(`${name}: ""`, `${name}: "${value}"`);
  writeFileSync(file, text);
}

/** The environment of a session: `gh` is the stand-in, and the real one could not sign in. */
export function environment(state, callsLog) {
  const own = Object.entries(process.env).filter(([name]) => !/^CLAUDE(?!_CONFIG_DIR)/.test(name));
  return {
    ...Object.fromEntries(own),
    PATH: `${here('gh')}:${process.env.PATH}`,
    GH_TOKEN: 'trial',
    TRIAL_GH_LOG: callsLog,
    TRIAL_GH_ISSUE: state === 'in progress' ? 'planned' : 'outline',
  };
}
