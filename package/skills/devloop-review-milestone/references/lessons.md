# From lessons to changes

A lesson that stays in a report is forgotten by the next session. A few that become changes
are worth more than a long list.

## Find them

Go through each time the work went back, each bug found after its issue was closed, and
each thing that surprised the user. For each one:

1. What happened, in one line?
2. In which step did it enter?
3. What is the earliest step that could have caught it?

Put together those with the same answer to 3. One that happened twice, or cost a lot,
is worth a change. One that happened once and cost little usually is not.

## Choose the change

Take the first that fits:

1. **A check.** A test, a lint rule or a structure check catches it at the moment it
   happens, and nobody has to remember. Make it fail once on the original mistake before
   trusting it.
2. **A line in the project's Overrides,** in `.agents/process.md`, when no machine can
   check it. Say what differs, why and since when. See whether an older line can go: every
   line makes the others easier to miss.
3. **An issue on devloop,** when the process itself led to it. Describe what happened in
   general terms: that repository is public.

A check becomes an issue of the project, planned and worked like any other.
