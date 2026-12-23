# devloop

A way of working for building software with AI agents, packaged so that it can be installed into any
project. Start with [docs/overview.md](docs/overview.md).

| Folder | Holds |
|---|---|
| `package/` | everything that is copied into a project |
| `cli/` | the installer: `devloop init` |
| `docs/` | why each part is as it is; a page mirrors the file it explains |
| `test/` | tests of devloop's own code |

## Working here

- devloop is not installed in this repository yet. Until it is, follow
  [package/agents-block.md](package/agents-block.md), and use the skills by reading
  `package/skills/<name>/SKILL.md`.
- Work comes from the GitHub issues of the current milestone. An issue marked "Not planned yet" is
  planned with `devloop-plan-issue` first.
- Run the tests: `node --test "test/**/*.test.mjs"`.
- A change to a rule or a skill changes its page in `docs/` in the same pull request, with what the
  change rests on.
- This repository is public. Name no private project, person or note in it. A lesson from a project
  is written in general terms.
- The files in `package/` must work with any agent tool, and in any project. What only one tool
  offers stays a thin layer on top.
