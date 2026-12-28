@AGENTS.md

## Claude Code

- `.claude/settings.json` lints and formats every file you edit (`eslint --fix`, then Prettier) and reports remaining lint problems back to you; fix them before moving on. Don't hand-format: Prettier decides the layout.
- Before you finish a turn with uncommitted changes to TypeScript in `src/`, `e2e/` or `scripts/`, a Stop hook runs the type check, the unit tests related to those changes and, for `src/`, the architecture rules (`.claude/hooks/verify-on-stop.mjs`, the same file as in Gipfelfenster). If it reports failures, fix them, or say plainly what still fails and why. It is a quick guard, not a replacement for the `verify-change` skill.
- Some commands are denied on purpose (reading `.env*`, production deploys, force pushes), and so are the owner's personal connectors in web sessions (`mcp__Gmail` and others). Don't work around a denial; ask the user instead.
- Project skills in `.claude/skills/`: use `verify-change` before calling a change done, and `privacy-check` whenever a change touches data that is collected, stored, logged or sent to a third party.
