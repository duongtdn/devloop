// Asks the user before anything is written.

/**
 * Whether the user agrees. `yes` and `ask` are those of the command: go on without asking, and
 * how to ask, null when there is no terminal. If not, it says that nothing was changed.
 */
export async function isAgreed({ yes, ask, print }, question) {
  if (yes) return true;
  if (!ask) {
    print('\nNothing was changed: there is no terminal to ask at. To go on, run again with --yes.');
    return false;
  }
  if (isYes(await ask(`\n${question} [y/N] `))) return true;
  print('Nothing was changed.');
  return false;
}

/** Only a clear yes: Enter and the end of the input (null) are not one. */
const isYes = (answer) => /^\s*(y|yes)\s*$/i.test(answer ?? '');
