# The QA gate

Run it on the finished work, before the report. Each line needs evidence: output, a file, a
link. "Not run" is an honest answer; "should pass" is not.

## The machine part

- [ ] The verify command is green, run in full. Compare it with the result from step 0.
- [ ] The devloop guard is green: `.agents/devloop/` has the script.

## The review part

For an issue with a test plan:

- [ ] **R1** Every line of the test plan has its test.
- [ ] **R2** Each new test was seen failing on its assertion in the test commit.
- [ ] **R3** No test changed since then, or each change has its go-back on the issue.
- [ ] **R3b** Each new test failed when its behavior was broken, and the code was restored.

For every issue:

- [ ] **R4** The design docs, the architecture note and the ADRs say what is now true.
- [ ] **R5** Each item of "Done when" was checked the way the issue says.
- [ ] **R6** No skipped test, debug output or loose TODO is left.
- [ ] **R7** The six questions of [simple.md](simple.md), one line each.
- [ ] **R8** Shortcuts: none. Or each was approved by the user and has a GitHub issue with
      the reason, the simple fix put off and a date, and the code names that issue.

There is no coverage target. Look at the lines the tests never run, and say why that is
acceptable or go back.
