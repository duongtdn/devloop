---
name: devloop-discuss
description: Use this skill when the user wants to discuss, design, compare options or decide something, or to resume an earlier discussion, even if they only ask "what do you think?" or "let's continue". Also use it when another devloop step needs a decision from the user.
---

# Discuss

A discussion ends in decisions the user understands and could explain, each
recorded with its reason.

## Where we are

Any step can call this skill: roadmap → milestone → issue → work → review. When
the discussion ends, go back to the step that called it.

## Read first

- `.agents/process.md`, for where the records live.
- The notes, decisions and docs the topic rests on. To resume, take the newest
  meeting note and follow its "Resume here", or read the issue that is being planned.

If a record you need is missing or contradicts another, say so before going on.

## Steps

1. **List the questions.** Put first the ones others depend on.

   ■ STOP: the user agrees on the list and its order. Write no file before that.

   Then open the note that the decisions go into: a meeting note from
   [the template](assets/meeting-note.md), or the current one. While you plan an issue
   that exists already, the issue is the note, and no meeting note is opened.

2. **Take one question at a time.** Choose its weight by what a wrong choice
   costs to undo. When unsure, use the full form. The user can always ask for it.

   **Full form**, when it is costly to undo or touches many parts:
   - Where we are, in a small picture: the questions, what is settled, this one.
   - What the question really asks, why it comes up now, what it rests on.
   - The evidence. If the answer matters and is not known, use
     `devloop-run-spike` instead of guessing.
   - Two or three options that differ in substance, not in name. For each: what
     it means for the user, what it costs, what the likely next change would
     cost under it, what it assumes. An option with no cost is not understood yet.
   - Your recommendation, its reason, and what would change your mind. Never
     recommend an option because it is less work now.

   **Light form**, for the rest: one or two lines of background, the
   recommendation with its reason, the main alternative.

   ■ STOP: the user decides. Do not start the next question in the same message.

3. **Record it at once** in the note: the decision, its reason, what was
   rejected. Then, if it applies:
   - a design decision that is costly to change → `devloop-write-adr`;
   - a business or process decision → a decision record, where the project keeps
     them.

   Go back to 2 until the list is empty. A new question joins the list; it does
   not interrupt the current one unless the current one depends on it.

4. **Close.** Give the user what was decided, what is open and what is parked.
   Leave the note so that a fresh session can go on from it alone; in a meeting note,
   update "Resume here".

## Done when

Every question on the list is decided, or parked by the user, and is in the note.

## Go back when

- An answer contradicts an earlier decision: say which one and reopen it with
  the user. Never let the two stand.
- The user's answer shows the question was not clear: explain it again, with
  another example, before recording anything.
