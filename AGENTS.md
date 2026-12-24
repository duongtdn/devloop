# devloop

A way of working for building software with AI agents, packaged so that it can be installed into any
project. Start with [docs/overview.md](docs/overview.md).

| Folder | Holds |
|---|---|
| `package/` | everything that is copied into a project |
| `cli/` | the command: `devloop init` and `devloop update` |
| `docs/` | why each part is as it is; a page mirrors the file it explains |
| `scripts/` | what only this repository needs |
| `test/` | tests of devloop's own code |
| `trials/` | trials of the skills with real sessions, run by hand, and their results |

## Working here

- devloop is installed here, as in any project. Its files are copies: change the ones in `package/`,
  then run `npm run sync`, and commit both. A test fails when they differ.
- Work comes from the GitHub issues of the current milestone. An issue marked "Not planned yet" is
  planned with `devloop-plan-issue` first.
- Run the tests: `npm test`.
- A change to a rule or a skill changes its page in `docs/` in the same pull request, with what the
  change rests on.
- This repository is public. Name no private project, person or note in it. A lesson from a project
  is written in general terms.
- The files in `package/` must work with any agent tool, and in any project. What only one tool
  offers stays a thin layer on top.

<!-- devloop:start (managed by devloop: do not edit; put deviations in .agents/process.md, "Overrides") -->
## How we work: devloop

The user's understanding must keep pace with the work. That comes before speed.
Project values (commands, where records live) and overrides: `.agents/process.md`.

### Rules that always hold

1. **Stay on the same page.** The user does not see what you have read or
   thought. Give the background, say where we are in the whole, show a picture
   or an example, and cite the evidence for each claim. Say what you have not
   checked. Ask one question at a time.
2. **Simple, not easy.** Build only what the task needs. Within that, prefer the
   change that keeps the next one local, and refactor first if it takes that. Ask:
   would we be glad if the next ten changes copied this one?
3. **The user reviews before each commit.** Show the change and wait for the OK.
4. **Stop, do not work around.** Stop when an earlier step proves wrong; when the
   work must break a documented assumption, add a dependency or take a
   shortcut; or when a third different approach to the same failure has failed.
   Find the root cause with the user and fix the earliest wrong step. A good stop
   is a good result.
5. **Never loosen a check to go green.** Tests after their test-red commit, the
   verify command, lint and CI stay as they are. If a check is wrong, rule 4
   applies.
6. **An accepted ADR binds.** If the work cannot respect it, stop and say so.
   Only the user accepts an ADR.
7. **Do not edit devloop's files:** this block, `.agents/skills/devloop-*`,
   `.agents/devloop/`, `.github/workflows/devloop.yml`.

### Which skill to use

| The user wants to… | Skill |
|---|---|
| discuss or decide something | `devloop-discuss` |
| set or change goals, architecture or the order of milestones | `devloop-plan-roadmap` |
| plan a milestone and cut it into issues | `devloop-plan-milestone` |
| prepare an issue or a bug fix for work | `devloop-plan-issue` |
| build, fix or continue a planned issue | `devloop-work-issue` |
| demo, review or close a milestone | `devloop-review-milestone` |
| get evidence for a question by trying it | `devloop-run-spike` |
| record or change a design decision | `devloop-write-adr` |

If a skill does not load, read `.agents/skills/<name>/SKILL.md` and follow it.
<!-- devloop:end -->
