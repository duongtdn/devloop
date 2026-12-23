# How devloop works, and why

These pages explain devloop to the people who use it or change it. They stay in this
repository; a project gets only the files under `package/`.

## The problem

An agent can write code faster than a person can understand it. The gap is easy to miss:
everything runs, the tests are green, and one day the person who owns the product cannot say how it
works, or whether a change is safe. That is cognitive debt.

devloop puts one thing first: **the user's understanding keeps pace with the work.** It costs
speed, on purpose. The agent stops often, explains before it asks for approval, and never decides
alone on something that is costly to undo.

## One feature, from idea to merge

Say the product plays lessons, and someone wants to pause one.

```
roadmap ─► milestone ─► issue ─► work ─► review ─► the next milestone
   │           │          │        │        │
 "learners   "a lesson  "the     tests,    you try it and
 can study    can be    voice    then      decide: accept,
 at their     paused"   stops    code      extend or pivot
 own pace"              too"
```

| Step | Skill | You decide | What is left behind |
|---|---|---|---|
| Roadmap | `devloop-plan-roadmap` | the goals, the architecture, the order | master plan, architecture note |
| Milestone | `devloop-plan-milestone` | what to try at the end, and the issues | a GitHub milestone and its issues |
| Issue | `devloop-plan-issue` | the design, and how it will be proven | the full issue |
| Work | `devloop-work-issue` | whether the tests are right, then the code | a merged pull request |
| Review | `devloop-review-milestone` | accept, extend or pivot | a milestone report |

Three more skills help at any step: `devloop-discuss` to settle a question, `devloop-run-spike` to
get evidence by trying, `devloop-write-adr` to record a design decision that binds later code.

A step hands over through what it leaves behind, never through the chat. A new session, or another
person, can go on from there.

## Two kinds of tests

| | The project's tests | devloop's own tests |
|---|---|---|
| Live in | your project | this repository, `test/` |
| Check | that your product does what it should | that devloop's guard and installer work |
| Copied into your project | they are already yours | no |

The **guard** is a script devloop puts in your project. It watches the project's tests: once you
have reviewed them, nobody changes one without saying so.

## Where each thing is written

| Layer | File in a project | Read |
|---|---|---|
| Rules that always hold | a marked block in `AGENTS.md` | at the start of every session |
| How to do each step | `.agents/skills/devloop-*/` | when the step is reached |
| This project's values and exceptions | `.agents/process.md` | when a skill needs them |
| What a machine can check | `.agents/devloop/`, and a workflow | on every pull request |
| Why it is so | these pages | when someone wonders, or wants to change it |

A skill is loaded only when its moment comes. So a rule that must hold in every session is in the
block, and nearly nothing else is: each line there makes the others easier to miss.

## How to read the other pages

One page for [the rules](rules.md), one for [the installer](cli.md), then one per skill. Each entry
gives the rule, why, what it rests on, what was rejected, and how sure we are:

- **tried:** we ran it, and the page says how much;
- **sourced:** someone else's published work, which we have read;
- **judgment:** our reasoning only. Most of devloop is this, until real use shows otherwise.
