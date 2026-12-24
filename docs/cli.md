# Why `init` and `update` work this way

The command, [devloop.mjs](../cli/devloop.mjs), talks to the terminal. [init.mjs](../cli/init.mjs) and
[update.mjs](../cli/update.mjs) tell the story: they check, ask and report.
[plan.mjs](../cli/plan.mjs) knows what devloop puts in a project. For `init`,
[ignored.mjs](../cli/ignored.mjs) asks git what it would leave out, and [write.mjs](../cli/write.mjs)
writes and undoes. For `update`, [git.mjs](../cli/git.mjs) asks git what could be lost, and
[replace.mjs](../cli/replace.mjs) finds and makes the changes.

`init`:

```
find the folder ─► installed? ─► plan ─► look for problems ─► show, ask ─► write ─► what is left
                       │                       │                  │          │
               say so, name what         found: stop          no: stop   error: undo
               is missing: stop
```

One list says what devloop puts in a project. What is shown, checked, written and undone all come
from it, so a new file is added in one place.

`update`, whose reasons start at [Git is the way back from an update](#git-is-the-way-back-from-an-update):

```
installed? ─► git works? ─► devloop's files committed? ─► show, ask ─► look again ─► write, version last
    │             │                    │                     │             │              │
  stop          stop           no: stop, name them        no: stop   changed: stop   error: name it, and
                                                                                     the way back
```

## `init` never writes over a file

- **Why:** one rule that is easy to check, and no moment when the command can destroy a file. It
  looks before it asks, and reports every problem at once. A file that appears while the question
  waits is safe too: each file is created only if nothing is there.
- **Rejected:** asking what to do with each file. It is a long talk before the user knows devloop.
- **How sure:** the tests show that nothing is overwritten. That stopping is acceptable is judgment.

## In your `AGENTS.md` and `CLAUDE.md`, it adds its part at the end

- **Why:** the file is yours, so your part comes first, and its title and any `---` header stay as
  they are. A `CLAUDE.md` that imports `AGENTS.md` already, or is a link to it, is left as it is.
  Through any other link it does not write: that could change a file outside the project.
- **Rejected:** the start of the file. The rules would be seen sooner, but a header would break.
- **The cost:** in a long file the rules are easier to miss. If the file ends inside a code block or a
  comment that is not closed, they may be read as a part of that.
- **How sure:** tried, but little: with 266 lines before the rules, three sessions out of three still
  waited for the user before a commit, as many as without them. See [the results](../trials/results.md).

## If one of the two changes while the question waits, it stops

- **Why:** it does only what you agreed to. The plan may no longer be true, for example when someone
  has just added the import.
- **How your text is kept:** it only adds to the end and never writes your text again, so the text
  survives even if the process is killed. Both files come late, just before the version. After a
  failure it cuts off exactly what it added, unless someone changed the file since; then it names it.
- **Rejected:** adding to the newest text.
- **The cost:** you run it again.
- **How sure:** tried by the tests, and by hand for a file that is edited right after it was written.

## Installed means that the version is there

- **Why:** `.agents/devloop/version` is written last, so it is there only when an installation ran to
  its end. A second run changes nothing. It names what is missing, as in a clone of a project that
  ignores `.claude/`. When another version is installed it compares nothing, since that one may have
  other parts.
- **Rejected:** looking at the version alone, which would say that all is well in that clone; creating
  the missing parts again, which could bring back what someone removed on purpose.
- **The cost:** you get the missing parts back yourself.
- **How sure:** judgment.

## It says what git ignores, and goes on

- **Why:** many projects ignore `.claude/`. Everything then works for the one who ran `init`, and those
  who clone the project have no skills. The plan names the files and the line that hides them, and at
  the end it gives the command that commits them all the same.
- **Rejected:** editing `.gitignore`, which may hide things on purpose; stopping, which blocks someone
  who wants devloop only for themselves.
- **The cost:** a skill that a later version adds must be added with `git add -f` again. `update` says so.
- **How sure:** the command is tried by a test, with a clone. That people act on the note is judgment.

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

## It undoes its work after a failure

- **Why:** what is left of half an installation would make the next run stop, until the user removed
  it by hand. It is safe because it removes only what it created, and a folder only if it is
  empty.
- **Rejected:** only listing what was written. It does that for what it cannot remove.
- **The limit:** a process that is killed while writing leaves files. The next run names them.
- **How sure:** tried. The first test of this let a cleanup through that deleted the user's own
  files; breaking the code on purpose showed it, and the test was corrected.

## Git is the way back from an update

- **Why:** an update replaces files, so someone's edit of them could be lost. `update` stops when one
  of the files it may write has changes that are not committed. An edit that is committed is
  overwritten, and `git diff` shows it. After a failure it gives the git command that puts all back;
  the version is written last, so it is still the old one.
- **Rejected:** keeping a hash of each installed file, to tell an edit from an old version. It would
  not help projects that have 0.1.0, and rule 7 says not to edit these files.
- **The cost:** nobody is told that an edit was overwritten: you have to read the diff. Without a
  repository there is no update.
- **The limit:** git cannot bring back what it ignores and does not hold. `update` says so before it
  asks. It does not stop, since that would block a project that ignores `.claude/`.
- **How sure:** the way back is tried by a test that runs the command. That people read the diff is
  judgment.

## There is no command that only checks

- **Why:** `npx @duongtdn/devloop@latest update` runs the code of the newest version, so it knows both
  versions without asking npm. It shows them and every change before it asks; the answer "N" is the
  check.
- **Rejected:** `check`, which would be one more command, and would need the network.
- **The cost:** you have to type `@latest`: without it, npx may run a version that it kept.
- **How sure:** judgment.

## An update makes devloop's files exactly those of its version

- **Why:** then there is one state for each version. What the version does not have is removed, such as
  a skill with another name, so names that start with `devloop-` are devloop's. The same version is
  compared too, so `update` also brings back links that a clone lacks. It never goes back to an older
  version.
- **What stays:** `process.md`, all other files, and the text around the markers in `AGENTS.md` and
  `CLAUDE.md`, byte for byte. A `CLAUDE.md` without markers is left as it is, since someone may have
  taken them out on purpose. If the markers in `AGENTS.md` are not there exactly once it stops, because
  it could cut your text.
- **Not done:** saying that `process.md` lacks a value that a new version needs. No version adds one
  yet; the one that does adds this too.
- **How sure:** tried by the tests, and once in a clone of a real project that had 0.1.0.

## This repository installs devloop in itself

- **Why:** we then meet what a user meets. The installed files are real copies, made by `init`. After a
  change in `package/`, `npm run sync` ([sync.mjs](../scripts/sync.mjs)) makes them again, and a test
  fails when that is forgotten. Neither has a list of its own: both use the plan of `init`. `sync` is
  `update` without the question and without git, since here the change is not committed yet.
- **Rejected:** links to `package/`, which no user has; keeping the released version, so that agents
  here would follow old rules after we changed them.
- **The cost:** a change to a skill shows twice in a pull request.
- **How sure:** judgment.

## A version is published by hand, after a check

The steps, on `main` with everything merged:

1. Raise `version` in `package.json` in a pull request of its own, with `npm run sync`. (0.1.0 needed none.)
2. `npm publish --dry-run`, and read which files go in.
3. `npm login`, then `npm publish`. A person does this, not an agent.
4. Try it from npm in an empty project, then tag the commit: `git tag v<version>`, and push the tag.

- **Why:** a version number can be used only once, even after the version was removed. So
  [before-publish.mjs](../scripts/before-publish.mjs) runs by itself and stops `npm publish` unless the
  folder is what `main` is on GitHub, and the tests pass. One of them runs `init` from the packed
  version. `files` in `package.json` names what goes in, so a new folder is not published by accident.
- **Rejected:** a list to go through by hand, since a line is easily missed; publishing from GitHub
  Actions on a tag, since whatever holds a person's access to GitHub, an agent included, could then
  publish.
- **The cost:** npm has no proof of which commit a version came from. The tag says it, on our word.
- **The limit:** `--ignore-scripts` goes around the check. It is there for mistakes.
- **How sure:** each stop is tried by a test. When versions come out regularly, Actions could hand
  them in and a person approve each on npm.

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
