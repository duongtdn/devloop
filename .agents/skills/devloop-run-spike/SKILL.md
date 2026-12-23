---
name: devloop-run-spike
description: Use this skill when a question matters to a decision and the answer is not known but can be tried, such as whether a tool, library, format or approach behaves as assumed. Also use it when the user asks for a spike, a proof of concept or a quick experiment, or when you are about to rest a decision on a guess.
---

# Run a spike

A spike is a small experiment that answers one question with evidence. Its code
is thrown into the record, never into the product.

## Where we are

A discussion or a planning step calls this skill, and the answer goes back to it.
A spike is not an issue and has no pull request of its own.

## Read first

- The question as it stands in the discussion, and the options it decides between.
- The project's earlier spikes (`.agents/process.md` says where). The answer may
  exist already; check that its versions still hold.

## Steps

1. **Write the question before running anything**, in a README made from
   [the template](assets/spike-readme.md): the question, and which result leads to
   which choice. If every result leads to the same choice, there is nothing to try.

2. **Pick the smallest experiment** that can tell the results apart.
   - If it is small and stays on this machine, tell the user in one line and start.
   - If it costs money, takes long, or touches anything outside this machine:

   ■ STOP: the user agrees first. Say what it costs and what it touches.

3. **Run it** in its own folder, `YYYY-MM-DD-<topic>/`, among the project's spikes.
   Keep the raw output beside the README. Leave secrets and personal data out.

4. **Write down what happened**: the setup with versions, the results, the
   conclusion, the limits. Keep what you saw apart from what you conclude. Report
   a result that goes against your recommendation as plainly as one that supports it.

5. **Take the answer back** to the discussion, with a link to the README.

## Done when

The README answers the question, or says plainly that it is not settled and what
would settle it.

## Go back when

- The result shows the question was the wrong one: return to the discussion with
  that, and do not stretch the result to fit.
- The experiment keeps growing: stop and ask the user whether it is still worth it.

## Afterwards

The folder is a frozen record: nothing imports it, builds it or maintains it. Code
worth keeping becomes an issue and is written again under the normal steps.
