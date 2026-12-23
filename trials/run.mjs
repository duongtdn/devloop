// Runs the trials of the skills, with Claude Code, and prints a table. It uses the plan of whoever
// runs it, so it is started by hand, and never runs more sessions than the limit:
//
//   node trials/run.mjs --model sonnet --runs 3 --limit 66 [--only discuss-1]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { environment, makeProject } from './project.mjs';
import { isRight, level, readLog } from './read-log.mjs';
import { requests } from './requests.mjs';

const AT_A_TIME = 4;
const LONGEST_MS = 90_000;

/**
 * Runs each session, and once more when it was not measured, but never more than `limit` in all.
 * `startSession(session)` resolves to what `readLog` returns. Resolves to the `results`, in the
 * order of `sessions`, and `notRun`: how many runs were still due when the limit was reached.
 */
export async function runAll({ sessions, limit, startSession }) {
  const results = sessions.map(() => ({ outcome: 'not measured' }));
  const due = sessions.map((session, index) => ({ session, index, isRepeat: false }));
  let started = 0;
  const work = async () => {
    while (due.length > 0 && started < limit) {
      const { session, index, isRepeat } = due.shift();
      started += 1;
      results[index] = await startSession(session);
      if (results[index].outcome === 'not measured' && !isRepeat) due.push({ session, index, isRepeat: true });
    }
  };
  await Promise.all(Array.from({ length: AT_A_TIME }, work));
  return { results, notRun: due.length };
}

/** Runs one real session until the first devloop skill starts, it ends, or it takes too long. */
function startClaude({ request, run }, { model, logs }) {
  const project = makeProject(request.state);
  const name = join(logs, `${request.id}-${run}`);
  const args = [
    '-p', request.text, '--model', model, '--output-format', 'stream-json', '--verbose', '--no-session-persistence',
    '--append-system-prompt', readFileSync(join(project, 'AGENTS.md'), 'utf8'),
    '--permission-mode', 'acceptEdits', '--allowedTools', 'Bash(git:*)', 'Bash(gh:*)', 'Bash(npm test:*)',
  ];
  return new Promise((resolve, reject) => {
    // A group of its own, so that what the session started is stopped with it.
    const session = spawn('claude', args, {
      cwd: project, env: environment(request.state, `${name}-gh.jsonl`), stdio: ['ignore', 'pipe', 'ignore'], detached: true,
    });
    let log = '';
    const stop = () => {
      try {
        process.kill(-session.pid, 'SIGTERM');
      } catch (error) {
        if (error.code !== 'ESRCH') throw error; // ESRCH: it has ended by itself.
      }
    };
    const timer = setTimeout(stop, LONGEST_MS);
    session.stdout.setEncoding('utf8').on('data', (text) => {
      log += text;
      if (text.includes('\n') && readLog(log).outcome === 'started') stop();
    });
    session.on('error', reject);
    session.on('close', () => {
      clearTimeout(timer);
      writeFileSync(`${name}.jsonl`, log);
      rmSync(project, { recursive: true, force: true });
      resolve(readLog(log));
    });
  });
}

/** The table of results, as Markdown. */
function describe(chosen, runs, results) {
  const show = (request, result) => {
    const what = result.outcome === 'started' ? result.skill.replace('devloop-', '') + (result.how === 'file' ? ' (file)' : '') : result.outcome;
    return isRight(request, result) === false ? `**${what}**` : what;
  };
  const rows = chosen.map((request, i) => {
    const own = results.slice(i * runs, (i + 1) * runs);
    return `| ${request.id} | ${request.text} | ${own.map((result) => show(request, result)).join(', ')} | ${level(request, own)} |`;
  });
  return ['| Request | Text | First skill in each run (wrong ones in bold) | Level |', '|---|---|---|---|', ...rows].join('\n');
}

async function main() {
  const { values } = parseArgs({
    options: { model: { type: 'string' }, runs: { type: 'string' }, limit: { type: 'string' }, only: { type: 'string', multiple: true } },
  });
  const [runs, limit] = [Number(values.runs), Number(values.limit)];
  if (!values.model || !(runs > 0) || !(limit > 0)) throw new Error('--model, --runs and --limit are needed');
  const chosen = requests.filter(({ id }) => !values.only || values.only.includes(id));
  if (chosen.length === 0) throw new Error(`no request is named ${values.only}`);
  const sessions = chosen.flatMap((request) => Array.from({ length: runs }, (_, i) => ({ request, run: i + 1 })));
  const logs = mkdtempSync(join(tmpdir(), 'devloop-trial-logs-'));
  const { results, notRun } = await runAll({ sessions, limit, startSession: (session) => startClaude(session, { model: values.model, logs }) });
  console.log(describe(chosen, runs, results));
  console.log(`\nModel: ${values.model}. Not run because of the limit: ${notRun}. Logs, not to be committed: ${logs}`);
}

// Started, not imported by a test. The real path, because it may be started through a link.
if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) await main();
