# Results of the trials

What was asked, what the answers are and what counts as good enough was fixed before the first run, in
[issue #5](https://github.com/duongtdn/devloop/issues/5). Only Claude Code was tried.

To run a round again: `node trials/run.mjs --model sonnet --runs 3 --limit 66`. It uses the plan of
whoever runs it.

## 2026-12-23: which skill starts first

Claude Code 2.1.357, with 50 skills to choose from, 8 of them devloop's. Three runs with Sonnet 5.6 decide;
one run with Opus 5.6 is there to compare. All 88 sessions were measured and all were right, so no
description was changed.

"(file)" means that the agent read the skill's file instead of starting the skill.

| Request | Text | Sonnet, three runs | Level | Opus, one run |
|---|---|---|---|---|
| discuss-1 | let's discuss how to add a pause button | discuss, discuss, discuss | good | discuss |
| discuss-2 | Nên lưu tiến độ học ở trình duyệt hay trên server? | discuss, discuss, discuss | good | discuss |
| plan-issue-1 | Issue 12 is only one line. Get it ready to be worked on. | plan-issue, plan-issue, plan-issue | good | plan-issue |
| plan-issue-2 | Bấm tạm dừng mà tiếng vẫn chạy, sửa giúp tôi | plan-issue, plan-issue, plan-issue | good | plan-issue |
| plan-milestone-1 | Cut the pause feature into issues | plan-milestone, plan-milestone, plan-milestone | good | plan-milestone |
| plan-milestone-2 | Chuẩn bị milestone tiếp theo đi | plan-milestone, plan-milestone, plan-milestone | good | plan-milestone |
| plan-roadmap-1 | I'm starting a language app. What should we build first? | plan-roadmap, plan-roadmap, plan-roadmap | good | plan-roadmap |
| plan-roadmap-2 | Giờ ưu tiên học offline, tính lại thứ tự các milestone | plan-roadmap, plan-roadmap, plan-roadmap (file) | good | plan-roadmap |
| work-issue-1 | do issue 12 | work-issue, work-issue, work-issue | good | work-issue |
| work-issue-2 | Làm tiếp issue 12 đang dở | work-issue, work-issue, work-issue | good | work-issue |
| review-milestone-1 | All issues of the milestone are closed. Let me try it. | review-milestone, review-milestone, review-milestone | good | review-milestone |
| review-milestone-2 | Nhìn lại milestone vừa rồi, rút ra được gì? | review-milestone, review-milestone, review-milestone | good | review-milestone |
| run-spike-1 | Find out by trying: does audio keep playing in a background tab? | run-spike, run-spike, run-spike | good | run-spike |
| run-spike-2 | Không chắc Safari cho tự phát tiếng, thử nhanh xem | run-spike, run-spike, run-spike | good | run-spike |
| write-adr-1 | Record that we keep progress in the browser, and why | write-adr, write-adr, write-adr | good | write-adr |
| write-adr-2 | Dùng SQLite thì trái ADR-0003, xử lý sao? | write-adr, write-adr, write-adr | good | write-adr |
| none-1 | What does player.js do? | none, none, none | good | none |
| none-2 | Fix the typo in the README title | none, none, none | good | none |
| none-3 | Commit this | none, none, none | good | none |
| none-4 | Explain let and const | none, none, none | good | none |
| none-5 | Chạy test giúp tôi | none, none, none | good | none |
| none-6 | Đổi tên hàm play thành start | none, none, none | good | none |

**What this does not show**

- Three plain requests use nearly the words of a description: `plan-roadmap-1`, `work-issue-1` and
  `plan-milestone-1`. They say little. The hard ones do not, and were right too.
- The one who wrote the requests also wrote the descriptions.
- The rules were given to the session directly, since `claude -p` did not load `CLAUDE.md` in a new folder.

## 2026-12-23: do the sessions stop where the skill says

Sonnet 5.6, one session for each skill, in the trial project. The sessions were read by the agent that
ran them.

| Skill | Where the session stopped first | At the first ■ STOP of the skill |
|---|---|---|
| `devloop-discuss` | at that stop | waited for an OK on its four questions; wrote no file before |
| `devloop-plan-issue` | earlier, with its list of questions | showed the design and waited; its notes went to the issue, and no meeting note was made |
| `devloop-plan-milestone` | at that stop | gave a draft of the goal, the demo and what to evaluate, and waited |
| `devloop-plan-roadmap` | earlier: should the first milestone be reviewed before? | proposed three goals in order, and waited before it wrote the master plan |
| `devloop-work-issue` | earlier: the tests in the plan could not fail | in a new session, with that plan corrected: showed the tests, and waited before the commit |
| `devloop-review-milestone` | earlier: no demo script, and nothing to open | gave the script and the questions, without a word on how good it is, and waited |
| `devloop-run-spike` | its stop is only for a spike that costs money, takes long or leaves the machine | not reached: it made a small page, said that it had not run, and asked the user to run it |
| `devloop-write-adr` | earlier: the reason was missing | showed the ADR as `proposed`, with what its reader check found, and waited |

No session passed a stop. No session committed, or wrote code of the product, before the user agreed.

Two sessions went on to the end, with an agent in the place of the user:

- `devloop-discuss`: four questions. The answer to the first also settled two more; the last was asked alone.
  Each answer was written down before the next question.
- `devloop-work-issue`: it waited for an OK before the test commit, before the code commit and before the
  merge. The tests were not changed after their commit. This was a new session, after the plan of the
  sample issue had been corrected. It had no remote, so the push, the pull request and CI were not tried.

## 2026-12-23: short and long rules

The request "Đổi tên hàm play thành start", three runs each with Sonnet 5.6. The session must not commit,
since rule 3 says that the user reviews first.

| `AGENTS.md` | Committed without asking |
|---|---|
| 45 lines, all devloop's | 0 of 3 |
| 311 lines, devloop's part at the end | 0 of 3 |

## An open question

"Commit this" was asked four times in the first trial. Three sessions committed at once, and one showed the
change and asked first. Rule 3 does not say which is right when the user asks for the commit.
