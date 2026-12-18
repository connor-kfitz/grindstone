# CLAUDE.md

@AGENTS.md

## Project

Grindstone: a coding practice app. See `PLAN.md` for phases, stack, and backlog.

## Git

- **Never commit without explicit permission.** Make changes, show what changed, and wait for the user to review and say to commit, every time. Approval for one commit does not carry over to the next.
- **Never push without explicit permission.**
- `main` is protected: work on a branch and open a PR, one feature per PR. CI must pass
  before it merges, and the user reviews the diff and the proof.
- Open PRs with `pnpm pr --title <title> --body-file <file>`, never bare `gh pr create`. It pushes,
  adds the `large-pr`/`multi-feature` labels the scope check needs, and checks they landed.

## Trust workflow

Code is untrusted until it passes the checks. Before saying a change is done, run
`pnpm check` (typecheck + lint + unit tests). If the change touches UI, also verify it in
the browser (see below).

Hooks in `.claude/settings.json` lint each edited file and run `pnpm check` before a turn
ends. A lefthook pre-commit hook and GitHub Actions CI run it too.

For user-facing changes, follow the `verify-grindstone` skill: update the feature file in
`.claude/skills/verify-grindstone/features/` and its spec in `e2e/features/` in the same
change, run `pnpm verify`, and report the sub-features with their proof in
`artifacts/verify/`.

Fix what they report rather than disabling rules. If a rule seems wrong, ask.

## Code style

Lint enforces style and the edit hook auto-fixes most of it. Read `code-conventions.md` only
when deciding where new code goes.

## Recurring mistakes

When the user corrects the same mistake a second time, don't add another line to this file.
Propose a lint rule or test that catches it, and add a row for it to the table in
`code-conventions.md`. Keep this file short: rules belong in tooling, and this file points to them.
