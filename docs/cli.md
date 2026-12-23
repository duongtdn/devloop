# Why `init` works this way

The command: [devloop.mjs](../cli/devloop.mjs) talks to the terminal, [init.mjs](../cli/init.mjs)
plans and checks, [write.mjs](../cli/write.mjs) writes and cleans up.

```
find the folder ─► plan ─► look for problems ─► show, ask ─► write ─► what is left
                                 │                  │          │
                           found: stop          no: stop   error: clean up
```

One list says what devloop puts in a project. What is shown, checked, written and cleaned up all
come from it, so a new file is added in one place.

## It stops when anything it would create exists

- **Why:** one rule that is easy to check, and no moment when the command can destroy a file. It
  looks before it asks, and reports every problem at once. A file that appears while the question
  waits is safe too: each file is created only if nothing is there.
- **Rejected:** inserting the block into an `AGENTS.md` that exists. That is useful, and is
  [its own issue](https://github.com/duongtdn/devloop/issues/4).
- **How sure:** the tests show that nothing is overwritten. That stopping is acceptable for now is
  judgment.

## It sets up at the root of the repository, or where you are when there is none

- **Why:** GitHub and the guard read these files only at the root. An empty folder before `git init`
  is a normal start of a project.
- **Rejected:** refusing outside a repository; running `git init` for the user.
- **The cost:** in a folder that holds several repositories, it warns but does not stop.
- **How sure:** judgment.

## `--yes` goes on without asking

- **Why:** an agent has no terminal to answer at. It can show the plan to the user first, then run
  again. Without a terminal and without `--yes`, nothing is written.
- **Rejected:** always asking for a terminal.
- **The cost:** an agent can use it without asking anyone. Nothing is overwritten or committed, so it
  can be undone.
- **How sure:** judgment.

## It cleans up after a failure

- **Why:** what is left of half an installation would make the next run stop, until the user removed
  it by hand. It is safe because everything it wrote is its own: nothing was there before. A folder
  is removed only if it is empty.
- **Rejected:** only listing what was written. It does that for what it cannot remove.
- **The limit:** a process that is killed while writing leaves files. The next run names them.
- **How sure:** tried. The first test of this let a cleanup through that deleted the user's own
  files; breaking the code on purpose showed it, and the test was corrected.

## `CLAUDE.md` holds the line `@AGENTS.md`

- **Why:** by [its documentation](https://code.claude.com/docs/en/memory), Claude Code reads
  `AGENTS.md` by itself from 2.1.277, but only when there is no `CLAUDE.md` in the working directory
  or above. Without the line, the rules would be lost in silence when a parent folder has a
  `CLAUDE.md`, when someone adds one later, or in an older version.
- **Rejected:** relying on `AGENTS.md` alone.
- **How sure:** sourced for when `AGENTS.md` is read. The documentation does not say how an import
  between two HTML comments is read; tried once in Claude Code 2.1.357, the rules were found.

## The skills are links in `.claude/skills/`

- **Why:** Claude Code looks for skills there, other tools in `.agents/skills/`. A link keeps one
  copy. It is relative, so it works in every clone.
- **How sure:** tried once: a new Claude Code session (2.1.357) listed all eight skills. Not tried
  on Windows.
