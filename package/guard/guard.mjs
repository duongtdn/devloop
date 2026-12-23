#!/usr/bin/env node
// Stub: written with the tests, before the code.
import { pathToFileURL } from 'node:url';

/** Does `path` match `pattern`? */
export function matches(pattern, path) {
  return undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = 99; // not implemented
}
