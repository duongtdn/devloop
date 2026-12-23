---
# What runs every check of this project, alike on a machine and in CI.
verify: "npm test"

# Which files are tests. The devloop guard watches them after the test commit.
tests:
  - "**/*.test.*"
  - "**/*.spec.*"

# The GitHub repository that holds the issues, as owner/name.
issues: "duongtdn/devloop"

# Only for a repository that shares records with others: the path to the one that
# holds them, such as "..".
workspace: ""

# Where each record lives, from the root of this repository. For one that is kept in the
# workspace, write "workspace".
records:
  master-plan: docs/plan/master-plan.md
  milestone-reports: docs/plan/milestones/
  architecture: docs/architecture.md
  design: docs/design/
  adr: docs/adr/                # its index is README.md in the same folder
  spikes: docs/spikes/
  meeting-notes: docs/notes/meetings/
  decisions: docs/notes/decisions/
---

# How devloop runs in this project

This file belongs to the project: devloop never overwrites it. The values above are read
by the skills and by the guard in CI.

An empty value is not decided yet. A skill that needs it stops and asks the user, then
writes the answer here. The same goes for a record in a workspace that cannot be reached.

## Overrides

Where this project works differently from devloop. An override wins over a skill
or a rule, so only the user adds, changes or removes one. For a single issue, write it in
the issue's plan instead.

| What differs | Why | Since |
|---|---|---|
| While an issue is being planned, `devloop-discuss` opens no meeting note: each decision goes into the issue, with its reason | The issue alone must be enough to build from, and a note would hold the same decisions a second time | 2026-12-23, #6 |
