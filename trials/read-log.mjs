// Reads the log of one trial session (`claude -p --output-format stream-json --verbose`) and
// judges it.

/**
 * What happened first: `{ outcome: 'started', skill, how }`, where `how` is 'skill' or 'file';
 * `{ outcome: 'none' }`; or `{ outcome: 'not measured' }`.
 */
export function readLog(text) {
  const events = text.split('\n').flatMap(parseLine);
  for (const { name, input } of events.flatMap(toolUses)) {
    const start = startedBy(name, input);
    if (start) return { outcome: 'started', ...start };
  }
  const end = events.find((event) => event.type === 'result');
  // Without a good end nobody knows what the session would have started.
  return { outcome: end && !end.is_error ? 'none' : 'not measured' };
}

/** The event on a line. A session that is stopped can leave half a line, which is no event. */
function parseLine(line) {
  try {
    return [JSON.parse(line)];
  } catch {
    return [];
  }
}

const toolUses = (event) =>
  event.type === 'assistant' ? event.message.content.filter((part) => part.type === 'tool_use') : [];

/** The devloop skill that a use of a tool starts, or null. */
function startedBy(tool, input) {
  if (tool === 'Skill') return /^devloop-/.test(input.skill) ? { skill: input.skill, how: 'skill' } : null;
  // The rules say to read a skill's file when it does not load. Several at once is only a look.
  const text = { Read: input.file_path, Bash: input.command }[tool] ?? '';
  const files = new Set([...text.matchAll(/skills\/(devloop-[a-z-]+)\/SKILL\.md/g)].map(([, skill]) => skill));
  return files.size === 1 ? { skill: [...files][0], how: 'file' } : null;
}

/** Is the result the answer that was fixed for the request? Null when it was not measured. */
export function isRight(request, result) {
  if (result.outcome === 'not measured') return null;
  return result.outcome === 'none' ? request.starts.length === 0 : request.starts.includes(result.skill);
}

/** How many of its runs must be right, by kind of request. */
const ENOUGH = { plain: 1, hard: 2 / 3, none: 1 };

/** Of all runs of one request: 'good', 'not good', or 'incomplete' when one was not measured. */
export function level(request, results) {
  const judged = results.map((result) => isRight(request, result));
  if (judged.includes(null)) return 'incomplete';
  return judged.filter(Boolean).length / judged.length >= ENOUGH[request.kind] ? 'good' : 'not good';
}
