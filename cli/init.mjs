/**
 * Sets up devloop in the project that holds `cwd`.
 *
 * - `yes`: go on without asking.
 * - `ask(question)`: resolves to what the user typed, or null at the end of the input. It is
 *   null itself when there is no terminal to ask at.
 * - `print(text)`: shows text to the user.
 *
 * Resolves to the exit code: 0 when devloop is set up, 1 in every other case.
 */
export async function init({ cwd, yes = false, ask = null, print }) {
  // Stub: not built yet.
}
