# Simple, not easy

Easy is what is near at hand. Simple is one concern in one place. The easy change is often
the one that tangles, and whatever is merged becomes the example the next session copies.

## Six questions

1. **Is there a new concept?** Then it has a name of its own and is not hidden in an `if`.
2. **How many places will the next change like this touch?** More than one is a sign that
   a refactor is missing.
3. **Does one piece do two jobs?** Rules mixed with input and output, errors with success,
   our logic with the framework's.
4. **Can the new behavior be tested alone?** If it needs the network or a real clock, a
   dependency is in the wrong place.
5. **Does it hide anything?** A swallowed error, a silent default, an unexplained number.
6. **Would we be glad if the next ten changes copied it?**

## Often easy, rarely simple

| Easy | Simple |
|---|---|
| Catch every error and go on | Catch the one expected, and say what it means |
| `if id == "X"` | Name the rule, and hold it as data |
| Copy a function and change a line | Take out the shared part, then vary it |
| A flag passed through many functions | Decide once, or make two functions |
| `sleep` until it works | Wait for the condition, or pass in the clock |
| A framework for one case | One function; generalize when the second case comes |

Fewer lines is not the aim. A reader who sees at once what the code is for is.
