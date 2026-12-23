# devloop

A way of working for building software with AI agents, in which your understanding of the work keeps pace with the work.

It is a set of rules, skills, checklists and templates in open formats (`AGENTS.md`, `SKILL.md`), and a check for pull requests. It is set up in a project with one command, and is meant for any agent tool that reads those formats.

**Status: 0.1 is being built, and is not on npm yet.** To try it in a project, with Node 22 or newer, run it from a clone:

```
node <clone>/cli/devloop.mjs init
```

It shows what it will create or change, and asks before it writes. In an `AGENTS.md` or `CLAUDE.md` that you have already, it adds its part at the end.

- [How it works, and why](docs/overview.md)
- [Why `init` works the way it does](docs/cli.md)
- [The rules](package/agents-block.md) and [the skills](package/skills)

The earlier Claude Code plugin of the same name is archived at [devloop-v0](https://github.com/duongtdn/devloop-v0). This is a new package, not its next version.

## License

[MIT](LICENSE)
