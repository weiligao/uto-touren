@AGENTS.md

## Claude Code

- `.claude/settings.json` lints every file you edit (`eslint --fix`) and reports remaining problems back to you; fix them before moving on.
- Some commands are denied on purpose (reading `.env*`, production deploys, force pushes). Don't work around a denial; ask the user instead.
- Project skills in `.claude/skills/`: use `verify-change` before calling a change done, and `privacy-check` whenever a change touches data that is collected, stored, logged or sent to a third party.
