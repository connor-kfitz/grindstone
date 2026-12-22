# Solve a problem

The problem page grows one class across levels (2 to 4). The header shows "Problem · N levels",
the problem's Py/TS solved marks (solved means every level passed in that language), its title,
summary, and difficulty and tag badges. Below it, a Levels column lists every level in order:
levels already passed are collapsed under "Level N: <title>" with a check, the current level is
open with its prompt and its "New methods" (each signature written the way the selected language
names it: `create_account(timestamp, account_id)` in Python, `createAccount(timestamp, accountId)`
in TypeScript, plus a description), and later levels read "Level N · Locked. Pass level N-1 to
unlock it." without giving away their title. The workspace has the same Language dropdown,
Python loading note, Monaco editor, run bar (Run tests, Ctrl/Cmd+Enter, Reset code / Undo reset)
and draft saving as the drill page; drafts are kept per problem and language
(`grindstone:draft:problem:<id>:<language>`). One editor holds the whole class: the starter covers
level 1 and the user adds methods as levels unlock. Run tests runs every test of every level up
to the current one, so a regression shows. Results are grouped by level ("Level 1 · 5 of 5
passed"); each test is a labelled call sequence, and a failing test lists its steps the way the
language writes the call, with the expected value, what came back or the error, and "Not run" for
the steps after the first wrong one. When an earlier level's test fails, a note says "A test from
an earlier level fails: something you changed broke it." Passing the current level shows "Level N
passed in <language>", unlocks the next level (per language) with a "Go to level N+1" button;
passing the last level shows "Solved in <language>: all N levels" and "Now solve it in <next
unsolved language>". Each finished run is saved under `problems` in `grindstone:progress`
(attempts and highest level passed per language) and counts toward the home page's streak and
heatmap on the same terms as drill runs.

## Sub-features

- `problem-open`: opening a problem shows its title, the level 1 prompt with Python method names, the Python starter, and the later levels locked
- `problem-open-language`: opening with `?lang=typescript` shows TypeScript method names and the TypeScript starter
- `problem-run-fail`: running the TypeScript starter reports "0 of 5 tests passed", grouped under "Level 1 · 0 of 5 passed", with the failing step's expected and actual values
- `problem-level-unlock`: passing level 1 in TypeScript shows "Level 1 passed in TypeScript", opens level 2's prompt, and the next run covers both levels ("All 9 tests passed")
- `problem-regression`: with level 1 passed, running code that breaks level 1 flags the earlier level's failure
- `problem-solved`: passing the last level shows "Solved in TypeScript: all 4 levels", and "Now solve it in Python" switches the language back to level 1
- `problem-run-pass-python`: the Python reference solution passes level 1 ("All 5 tests passed")
- `problem-draft-restored`: edited code survives a reload; Reset code restores the starter and offers "Undo reset"
- `problem-not-found`: an unknown problem id shows the not-found page, marked `noindex`

## How to get to it (user POV)

- Open a problem by its id: `/problems/[id]`, e.g. `/problems/bank-system`; add `?lang=typescript` to start in TypeScript
- The home page doesn't list problems yet (the next Phase 3 step), so the URL is the only entry point for now

## Driving it with Playwright

Preconditions: baseline only. Journeys use `bank-system` and read its prompts, test counts and
reference solutions from `problems/bank-system.json`. The reference solution covers every level,
so pasting it passes whichever level is current. Journeys that start past level 1 seed
`grindstone:progress` with `withProblemRun` before the page loads.

- **Open.** `pnpm verify --grep problem-open` visits `/problems/bank-system` and expects a level-1
  heading "Bank system", a heading "Level 1: Accounts, deposits and withdrawals", the text
  `create_account(timestamp, account_id)`, the editor showing `class Bank:`, and three
  "Locked" rows in the `list "Levels"`.
- **Open in a language.** `pnpm verify --grep problem-open-language` visits
  `/problems/bank-system?lang=typescript` and expects the `combobox "Language"` to read
  "TypeScript", the text `createAccount(timestamp, accountId)` and the editor showing `class Bank {`.
- **Fail.** `pnpm verify --grep problem-run-fail` runs the TypeScript starter and expects the status
  "0 of 5 tests passed", the heading "Level 1 · 0 of 5 passed", and a row starting
  "Fail: An account can only be opened once" whose first step reads
  `createAccount(1, "alice")` with "expected true, got false".
- **Unlock.** `pnpm verify --grep problem-level-unlock` pastes the TypeScript reference solution,
  runs, expects "All 5 tests passed" and "Level 1 passed in TypeScript", clicks "Go to level 2",
  expects the heading "Level 2: Transfers and top spenders" and a collapsed passed level 1, runs
  again and expects "All 9 tests passed" with groups for levels 1 and 2.
- **Regression.** `pnpm verify --grep problem-regression` seeds level 1 passed in TypeScript, opens
  the page in TypeScript, runs the starter and expects the earlier-level note and
  "Level 1 · 0 of 5 passed".
- **Solved.** `pnpm verify --grep problem-solved` seeds level 3 passed in TypeScript, pastes the
  reference solution, runs, expects "All 18 tests passed" and "Solved in TypeScript: all 4 levels",
  clicks "Now solve it in Python" and expects the language to read "Python" and level 1 current.
- **Pass in Python.** `pnpm verify --grep problem-run-pass-python` pastes the Python reference
  solution, runs and expects "All 5 tests passed" within 60 seconds.
- **Draft restored.** `pnpm verify --grep problem-draft-restored` pastes TypeScript, expects
  "Draft saved in this browser.", reloads and expects the pasted code, then clicks "Reset code" and
  expects the starter and an "Undo reset" button.
- **Not found.** `pnpm verify --grep problem-not-found` visits `/problems/no-such-problem` and
  expects "This page could not be found" and a `robots` meta tag set to `noindex`.
- **Proof.** Each sub-feature saves `artifacts/verify/solve-problem/<sub-feature-id>.png` and
  `.aria.yml`, captured after the result appears.

## Gotchas

- The level shown and run depends on saved progress for the selected language. A browser that
  already passed levels opens further in; clear `grindstone:progress` (or the problem's entry under
  `problems`) to start from level 1.
- Each level's tests sit in a `region "Level N tests"` holding a `list "Tests"`; a failing test's
  steps are a nested `list "Steps"`. The Pass/Fail/Not run word is screen-reader text before the label
  or call, as on the drill page.
- Several `list "Tests"` exist after a multi-level run, so scope by the level region first.
- Every Monaco, Pyodide and Select gotcha from [Solve a drill](./solve-drill.md) applies here too:
  paste code with `pasteCode`, read it with `editorText`, pick languages with `pickLanguage`,
  and allow 60 seconds for Python's first run.
