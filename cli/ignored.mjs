// Which of devloop's files git would leave out of a commit.
import { spawnSync } from 'node:child_process';

/**
 * The parts with an item that git ignores, each with the line that hides it, as in
 * `.gitignore:1`. It works before the files exist. Null when git cannot tell: there is no git
 * command, or no repository.
 */
export function findIgnored(root, parts) {
  const paths = parts.flatMap((part) => part.items).map((item) => item.path);
  const { status, stdout } = spawnSync('git', ['check-ignore', '--verbose', '-z', '--stdin'], {
    cwd: root, input: paths.join('\0'), encoding: 'utf8',
  });
  // 0: some are ignored, 1: none is.
  if (status !== 0 && status !== 1) return null;

  const rules = new Map();
  const fields = stdout.split('\0');
  for (let i = 0; i + 3 < fields.length; i += 4) {
    const [file, line, pattern, path] = fields.slice(i, i + 4);
    // It also gives the paths that a "!" pattern takes back.
    if (!pattern.startsWith('!')) rules.set(path, { where: `${file}:${line}`, pattern });
  }
  return parts.flatMap((part) => {
    const hidden = part.items.find((item) => rules.has(item.path));
    return hidden ? [{ shown: part.shown, ...rules.get(hidden.path) }] : [];
  });
}
