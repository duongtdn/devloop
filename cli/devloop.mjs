#!/usr/bin/env node
// The devloop command: reads the arguments, talks to the terminal, sets the exit code.
import { createInterface } from 'node:readline';
import { init } from './init.mjs';

const USAGE = `usage: devloop init [--yes]

  init    set up devloop in this project; shows what it will create, and asks once
  --yes   do not ask`;

process.exitCode = await main(process.argv.slice(2));

function main([command, ...options]) {
  if (command !== 'init' || options.some((option) => option !== '--yes')) {
    console.error(USAGE);
    return 1;
  }
  return init({
    cwd: process.cwd(),
    yes: options.includes('--yes'),
    ask: process.stdin.isTTY && process.stdout.isTTY ? askAtTerminal : null,
    print: (text) => console.log(text),
  });
}

/** Resolves to the line the user typed, or null when they end the input instead (Ctrl-D, Ctrl-C). */
function askAtTerminal(question) {
  return new Promise((resolve) => {
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    terminal.on('close', () => {
      console.log();
      resolve(null);
    });
    terminal.question(question, (answer) => {
      terminal.removeAllListeners('close');
      terminal.close();
      resolve(answer);
    });
  });
}
