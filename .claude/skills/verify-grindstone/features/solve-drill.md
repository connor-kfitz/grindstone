# Solve a drill

The drill page shows where the drill sits in its topic's path ("Loops · Step 4 of 10"), then
its title, difficulty, tags and prompt above a Monaco code
editor prefilled with starter code (syntax highlighting for both languages, and TypeScript
type errors as red squiggles). Python syntax errors are checked as the user types: the
error gets a red squiggle and a "Line N: message" line appears under the editor. The user picks Python or TypeScript, writes a solution, and
clicks "Run tests". The code runs in a Web Worker in the browser, and the Results section
reports how many tests passed, with each call (or the test's label, for drills graded by a
hidden check such as the Classes path, where the user writes only the class), its expected
value and what the code returned. When every test passes, a "Next step: <title>" link
appears. A Path navigation at the bottom links to the previous and next steps.
Code that runs longer than 5 seconds is stopped with a message about infinite loops.
Every finished run is recorded in localStorage for the home page's progress.

## Sub-features

- `drill-open`: opening a drill shows its title, prompt and Python starter code
- `drill-open-language`: opening a drill with `?lang=typescript` selects TypeScript and shows its starter code
- `drill-tab-indents`: Tab in the editor indents; Esc then Tab leaves the editor
- `drill-run-fail`: running the TypeScript starter code reports "1 of 3 tests passed" with failing rows
- `drill-run-pass-typescript`: running the TypeScript reference solution reports "All 3 tests passed"
- `drill-run-pass-python`: running the Python reference solution reports "All 3 tests passed"
- `drill-path-nav`: the page shows "Loops · Step N of M" and a Path navigation linking to the previous and next steps
- `drill-next-after-pass`: passing every test shows a "Next step: <title>" link that opens the next drill
- `drill-run-labelled`: on a class drill graded by a hidden check, missing code fails with "Dog is not defined" and passing rows show each test's label
- `drill-run-timeout`: an infinite loop is stopped after 5 seconds with an infinite-loop message
- `drill-python-syntax-error`: Python code with a missing colon gets a red squiggle and the message "Line 1: expected ':'"
- `drill-python-syntax-cleared`: replacing it with valid code removes the squiggle and the message
- `drill-not-found`: an unknown drill id shows the not-found page, marked `noindex`

## How to get to it (user POV)

- Open a drill by its id: `/drills/[id]`, e.g. `/drills/for-loop-range`; add `?lang=typescript` to start in TypeScript
- Click a drill in the Drills list on the home page (`/`); see [Home](./home.md)

## Driving it with Playwright

Preconditions: baseline only. Most journeys use the `for-loop-range` drill (loops step 4) and
read its reference solutions from `drills/for-loop-range.json`; `drill-run-labelled` uses
`class-init-fields`.

- **Open.** `pnpm verify --grep drill-open` visits `/drills/for-loop-range` and expects a
  level-1 heading "Keep a running total in a loop", the prompt text, and the Code editor
  showing `def sum_range(start, stop, step):`.
- **Open in a language.** `pnpm verify --grep drill-open-language` visits
  `/drills/for-loop-range?lang=typescript` and expects the "TypeScript" button in the
  `group "Language"` to have `aria-pressed="true"` and the editor to show `function sumRange(`.
  The home page's Continue card links here.
- **Tab indents.** `pnpm verify --grep drill-tab-indents` clicks into the Code editor,
  selects all and deletes, presses Tab and types `x`, and expects the editor to show `    x`
  with focus still on its `textbox "Code"`. Then it presses Escape and Tab and expects the
  "Run tests" button to be focused.
- **Fail.** `pnpm verify --grep drill-run-fail` clicks the "TypeScript" button in the
  `group "Language"`, expects it to have `aria-pressed="true"`, clicks
  "Run tests" and expects the status "1 of 3 tests passed" and a row starting
  `Fail: sumRange(0, 5, 1)`.
- **Pass in TypeScript.** `pnpm verify --grep drill-run-pass-typescript` picks
  TypeScript the same way, pastes the reference solution over the editor's contents, runs, and expects
  "All 3 tests passed".
- **Pass in Python.** `pnpm verify --grep drill-run-pass-python` pastes the Python reference
  solution, runs, sees "Loading Python…" or skips straight to the result, and expects
  "All 3 tests passed".
- **Path nav.** `pnpm verify --grep drill-path-nav` opens `for-loop-range`, expects the text
  "Loops · Step N of M" (from `drillPath()`), and in the `navigation "Path"` a link starting
  "← Previous · Step N-1" to the previous drill and one starting "Next · Step N+1" holding the
  next drill's title. Clicking Next opens that drill.
- **Next after pass.** `pnpm verify --grep drill-next-after-pass` passes `for-loop-range` in
  TypeScript, expects a link "Next step: <next title>", clicks it, and expects the next drill's URL.
- **Labelled tests.** `pnpm verify --grep drill-run-labelled` opens
  `/drills/class-init-fields?lang=typescript`, expects the editor to hold only
  `// Define the Dog class here`, runs it and expects "0 of 2 tests passed" with two rows
  mentioning "Dog is not defined", then pastes the reference solution and expects
  "All 2 tests passed" and a row `Pass: Dog("Rex", 3) has name "Rex" and age 3`.
- **Timeout.** `pnpm verify --grep drill-run-timeout` pastes TypeScript
  `function sumRange() { while (true) {} }`, runs, and expects the status
  "Stopped after 5 seconds. Check for an infinite loop." Run tests is enabled again.
- **Python syntax error.** `pnpm verify --grep drill-python-syntax-error` pastes
  `def sum_range(start, stop, step)` (no colon) with a `return 0` body into the Python
  editor, and expects the text "Line 1: expected ':'" in the `group "Code"` and exactly one
  `.squiggly-error` in the editor.
- **Python syntax cleared.** `pnpm verify --grep drill-python-syntax-cleared` does the same,
  then pastes the reference solution and expects no "Line N:" text and no `.squiggly-error`.
- **Not found.** `pnpm verify --grep drill-not-found` visits `/drills/no-such-drill` and
  expects the text "This page could not be found" and a `robots` meta tag set to `noindex`.
- **Proof.** Each sub-feature saves `artifacts/verify/solve-drill/<sub-feature-id>.png` and
  `.aria.yml`, captured after the result appears.

## Gotchas

- Python's first run loads Pyodide (about 10 MB) from `/pyodide/`. Those files are copied
  from `node_modules` by `pnpm pyodide:copy`, which `pnpm dev` and `pnpm build` run first. A
  server started some other way may 404 on them, and the run then ends in an error.
- The Python journey allows 60 seconds for the first load; don't lower it.
- The timeout journey takes at least 5 seconds by design.
- Don't assert a 404 status for unknown drills. With Cache Components the page streams, so
  the first request for an unknown id returns 200 with the not-found UI and `noindex`
  (`dynamicParams` is unavailable). Later requests for the same id may return 404 from cache.
- The language picker is a shadcn ToggleGroup (Base UI): a `group "Language"` of buttons,
  with `aria-pressed="true"` on the selected one. Clicking the selected button again does not
  deselect it.
- The Code editor is Monaco, loaded from `/monaco/vs/`. Those files are copied from
  `node_modules` by `pnpm monaco:copy` (part of `pnpm assets:copy`, which `pnpm dev` and
  `pnpm build` run first). Without them the editor stays on "Loading editor…".
- Monaco's input is a `div` with role textbox (EditContext), not a `<textarea>`, so
  `fill()` and `toHaveValue()` don't work. Read the code from the `.view-lines` element in the
  `group "Code"`, with non-breaking spaces turned back into spaces.
- Enter code by dispatching a `paste` ClipboardEvent on the textbox after Ctrl/Cmd+A.
  `keyboard.insertText` and `keyboard.type` go through auto-indent, so multi-line code gets
  indented twice.
- Python syntax checks run in their own worker (`src/workers/python-syntax.worker.ts`) with
  its own Pyodide, about 400 ms after the last keystroke. The first check waits for Pyodide to
  load, so the syntax journeys allow 60 seconds for the first message.
