# The reader check

The writer knows what the ADR means, so the writer cannot see what it fails to say.
Someone who has only the file can.

## The reader

One reader with a fresh context: a subagent where the tool has them, otherwise a new
session. Give it the ADR file and the cases from step 4 **without your verdicts**. Give
it nothing else: no discussion, no code, no hint of what worries you.

## What to ask

> You have only this ADR. For each case, answer:
> 1. Verdict: allowed, forbidden, not governed, or cannot tell. Quote the words you
>    rely on.
> 2. Confidence: high, medium or low.
> 3. Is there another reasonable reading? Which?
> 4. Does the reason the ADR gives require this verdict?
>
> Then add three to five borderline cases of your own and answer them the same way.

## What counts as a flag

- a verdict other than yours, or "cannot tell";
- confidence below high;
- another reasonable reading;
- a verdict the reason does not require. The text binds more than it should; readers
  who agree with each other do not reveal this one.

## Then

Fix the text and check again with a new reader: **two rounds at most.** New borderline
cases can always be found, so what remains goes to the user as a choice: bring it into
scope, write it under "Does not govern", or accept it and name it in "Revisit when".
