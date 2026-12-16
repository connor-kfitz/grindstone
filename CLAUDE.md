# CLAUDE.md

@AGENTS.md

## Project

Grindstone: a coding practice app. See `PLAN.md` for phases, stack, and backlog.

## Git

- **Never commit without explicit permission.** Make changes, show what changed, and wait for the user to review and say to commit, every time. Approval for one commit does not carry over to the next.
- **Never push without explicit permission.**

## Trust workflow

Code is untrusted until it passes the checks. Before saying a change is done, run
`pnpm check` (typecheck + lint + unit tests). If the change touches UI, also run `pnpm test:e2e`.

Hooks in `.claude/settings.json` lint each edited file and run `pnpm check` before a turn
ends. A lefthook pre-commit hook and GitHub Actions CI run it too.

Fix what they report rather than disabling rules. If a rule seems wrong, ask.

## Code style

Follow `code-conventions.md`.

- **No comments.** Never write comments in code, not even to explain why. Make the code
  self-explanatory through names and structure instead.
