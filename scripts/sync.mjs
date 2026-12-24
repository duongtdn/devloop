// Puts devloop's files in the project at the current folder back to what `init` creates from
// package/ today. Only for this repository, where package/ changes: npm run sync
// It is `devloop update` without the question and without git. Why it exists: docs/cli.md.
import { applyChanges, findChanges, findProblems } from '../cli/replace.mjs';

const project = process.cwd();
const problems = findProblems(project);
if (problems.length > 0) throw new Error(problems.join('\n'));
const failure = applyChanges(project, findChanges(project));
if (failure) throw new Error(`${failure.path}: ${failure.reason}`);
