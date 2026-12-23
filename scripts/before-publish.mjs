// Runs before `npm publish` (prepublishOnly in package.json) and stops it unless the project at the
// current folder is exactly what `main` is on GitHub, and its tests pass. Why: docs/cli.md.
import { spawnSync } from 'node:child_process';

const problems = findProblems();
if (problems.length === 0 && !testsPass()) problems.push('a test fails; see above');
if (problems.length > 0) {
  console.error(['\ndevloop cannot be published:', ...problems.map((problem) => `  - ${problem}`), ''].join('\n'));
  process.exitCode = 1;
}

/** What makes this folder differ from `main` on GitHub, and how to put it right. */
function findProblems() {
  const found = [];
  const branch = git('branch', '--show-current');
  if (branch !== 'main') found.push(`the branch is "${branch}", not "main": git switch main`);

  const changes = git('status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean);
  if (changes.length > 0) found.push(`${changes.length} changed or new files are not committed: see git status`);

  // Asks GitHub itself: origin/main is only what this machine saw last.
  const onGitHub = git('ls-remote', '--exit-code', 'origin', 'refs/heads/main');
  if (onGitHub === null) found.push('could not ask GitHub which commit "main" has');
  else if (onGitHub.split('\t')[0] !== git('rev-parse', 'HEAD')) {
    found.push('this commit is not the one that "main" has on GitHub: git pull, or merge a pull request');
  }
  return found;
}

/** What git prints, or null when it fails. It never waits for a password. */
function git(...args) {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  const { status, stdout } = spawnSync('git', args, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  return status === 0 ? stdout.trim() : null;
}

function testsPass() {
  return spawnSync('npm', ['test'], { stdio: 'inherit' }).status === 0;
}
