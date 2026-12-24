# devloop

A way of working for building software with AI agents, in which your understanding of the work keeps pace with the work.

It is a set of rules, skills, checklists and templates in open formats (`AGENTS.md`, `SKILL.md`), and a check for pull requests. It is set up in a project with one command, and is meant for any agent tool that reads those formats.

In your project, with Node 22 or newer:

```
npx @duongtdn/devloop init
```

It shows what it will create or change, and asks before it writes. In an `AGENTS.md` or `CLAUDE.md` that you have already, it adds its part at the end.

To move a project to the newest version, commit your work and run:

```
npx @duongtdn/devloop@latest update
```

It shows both versions and every file that will change, and asks. Your own files and text stay as they are.

**This is an early version:**

- The skills were tried in Claude Code only, on a small project. See [what was tried](https://github.com/duongtdn/devloop/blob/main/trials/results.md).
- Windows is not supported.
- The check for pull requests runs on GitHub.

Read more:

- [How it works, and why](https://github.com/duongtdn/devloop/blob/main/docs/overview.md)
- [Why `init` and `update` work the way they do](https://github.com/duongtdn/devloop/blob/main/docs/cli.md)
- [The rules](https://github.com/duongtdn/devloop/blob/main/package/agents-block.md) and [the skills](https://github.com/duongtdn/devloop/tree/main/package/skills)

The earlier Claude Code plugin of the same name is archived at [devloop-v0](https://github.com/duongtdn/devloop-v0). This is a new package, not its next version.

## License

[MIT](https://github.com/duongtdn/devloop/blob/main/LICENSE)
