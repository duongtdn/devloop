// Puts devloop's files in the project at the current folder back to what `init` creates from
// package/ today. Only for this repository, where package/ changes: npm run sync
// It commits nothing. Why it exists: docs/cli.md.
import { applyChanges, findChanges } from '../cli/replace.mjs';

const project = process.cwd();
applyChanges(project, findChanges(project));
