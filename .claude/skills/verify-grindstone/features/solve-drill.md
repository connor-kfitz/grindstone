# Solve a drill

The drill page shows where the drill sits in its topic's path ("Loops · Step 4 of 10") with its
Py/TS solved marks, then its title, prompt and badges, and a Path navigation to the previous
and next steps. At `lg` widths that column sits on the left and stays in view; on smaller
screens the Path navigation moves below the workspace. The workspace has a Language dropdown
(Python, TypeScript; options come from the language registry) (with a "Loading Python…" / "Python ready" note, since Python is loaded as soon as the
page opens) and a Monaco code editor prefilled with starter code (syntax highlighting for both
languages, and TypeScript type errors as red squiggles). Python syntax errors are checked as the
user types: the error gets a red squiggle and a "Line N: message" line appears under the editor.
Edits are saved per drill and language in localStorage (`grindstone:draft:<id>:<language>`),
shown as "Draft saved in this browser."; "Reset code" goes back to the starter and offers
"Undo reset". "Run tests" (or Ctrl/Cmd+Enter in the editor; on phones the Run bar sticks to the
bottom) runs the code in a shared Web Worker. Before the first run, the Results section lists each
test call with its expected value as "Not run". After a run it reports how many tests passed,
with each call (or the test's label, for drills graded by a hidden check such as the Classes
path), its expected value and what the code returned, written the way the language prints
values (`None`/`True`/`'a'` in Python). Runtime errors show as "Line N · ErrorType: message",
and `print()`/`console.log` output shows under each test. Code that doesn't load (a syntax
error, a missing function) shows one "Your code stopped on line N" block with a "Go to line N"
button, and every test row reads "Not run". If the editor already flagged a Python syntax
error, Run stops and says "Fix the syntax error on line N before running." Results from older
code are dimmed with "Code changed since this run.". When every test passes, a "Solved in
<language>" panel appears with "Now solve it in <next unsolved language>" (if one is left)
and "Next step: <title>". After two runs without a pass, "Stuck? Show a reference solution"
appears. Code that runs longer than 5 seconds is stopped with a message about infinite loops.
Finished runs are recorded in localStorage for the home page's progress; they count toward the
streak and heatmap only when the code differs from the starter and from the last counted run.

## Sub-features

- `drill-open`: opening a drill shows its title, prompt and Python starter code
- `drill-open-language`: opening a drill with `?lang=typescript` selects TypeScript and shows its starter code
- `drill-tab-indents`: Tab in the editor indents; Esc then Tab leaves the editor
- `drill-run-fail`: running the TypeScript starter code reports "1 of 3 tests passed" with failing rows
- `drill-run-pass-typescript`: running the TypeScript reference solution reports "All 3 tests passed"
- `drill-run-pass-python`: running the Python reference solution reports "All 3 tests passed"
- `drill-path-nav`: the page shows "Loops · Step N of M" and a Path navigation linking to the previous and next steps
- `drill-back-navigation`: going to the next drill and pressing Back shows the first drill with a working editor and no page errors
- `drill-next-after-pass`: passing every test shows a "Next step: <title>" link that opens the next drill
- `drill-run-labelled`: on a class drill graded by a hidden check, missing code fails with "Dog is not defined" and passing rows show each test's label
- `drill-run-timeout`: an infinite loop is stopped after 5 seconds with an infinite-loop message
- `drill-python-syntax-error`: Python code with a missing colon gets a red squiggle and the message "Line 1: expected ':'"
- `drill-python-syntax-cleared`: replacing it with valid code removes the squiggle and the message
- `drill-load-error`: TypeScript that doesn't compile reports "No tests ran: your code has an error." with one "Your code stopped on line 2" block and three "Not run" rows
- `drill-python-error-trimmed`: a Python runtime error shows "Line 3 · ZeroDivisionError: division by zero" and the test's print output, with no Pyodide internals
- `drill-draft-restored`: edited code survives a reload; Reset code restores the starter and offers "Undo reset"
- `drill-run-shortcut`: Ctrl/Cmd+Enter in the editor runs the tests
- `drill-pass-other-language`: passing in TypeScript shows "Solved in TypeScript" and "Now solve it in Python", which switches the language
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
  `/drills/for-loop-range?lang=typescript` and expects the `combobox "Language"`
  to read "TypeScript" and the editor to show `function sumRange(`.
  The home page's Continue card links here.
- **Tab indents.** `pnpm verify --grep drill-tab-indents` clicks into the Code editor,
  selects all and deletes, presses Tab and types `x`, and expects the editor to show `    x`
  with focus still on its `textbox "Code"`. Then it presses Escape and Tab and expects the
  "Run tests" button to be focused.
- **Fail.** `pnpm verify --grep drill-run-fail` opens the `combobox "Language"`,
  picks the "TypeScript" option, expects the combobox to read "TypeScript", clicks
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
- **Back navigation.** `pnpm verify --grep drill-back-navigation` opens `for-loop-range`, waits
  for the Python starter, clicks Next in the `navigation "Path"`, presses Back, and expects the
  starter again, then picks TypeScript and expects `function sumRange(`, with no uncaught page
  errors. Next keeps the left page in a hidden React Activity, which disposes Monaco; the
  `CodeEditor` remounts its editor when shown again. Without that, Back throws
  "InstantiationService has been disposed".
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
- **Load error.** `pnpm verify --grep drill-load-error` runs TypeScript with an unclosed `(` on line 2
  and expects the status "No tests ran: your code has an error.", the text "Your code stopped on
  line 2", and three rows in the `list "Tests"` containing "Not run:".
- **Python error trimmed.** `pnpm verify --grep drill-python-error-trimmed` runs Python that prints
  and then divides by zero on line 3, expects "0 of 3 tests passed", a first row containing
  "Line 3 · ZeroDivisionError: division by zero" and "start 0", and no "_pyodide" text.
- **Draft restored.** `pnpm verify --grep drill-draft-restored` pastes TypeScript, expects "Draft
  saved in this browser.", reloads and expects the pasted code, then clicks "Reset code" and
  expects the starter and an "Undo reset" button.
- **Run shortcut.** `pnpm verify --grep drill-run-shortcut` clicks into the TypeScript editor,
  presses ControlOrMeta+Enter and expects "1 of 3 tests passed".
- **Other language.** `pnpm verify --grep drill-pass-other-language` passes in TypeScript, expects
  "Solved in TypeScript", clicks "Now solve it in Python" and expects Python pressed.
- **Not found.** `pnpm verify --grep drill-not-found` visits `/drills/no-such-drill` and
  expects the text "This page could not be found" and a `robots` meta tag set to `noindex`.
- **Proof.** Each sub-feature saves `artifacts/verify/solve-drill/<sub-feature-id>.png` and
  `.aria.yml`, captured after the result appears.

## Gotchas

- Each Playwright test starts with empty localStorage, so drafts never leak between journeys.
  When driving by hand, a saved draft replaces the starter code; clear
  `grindstone:draft:*` keys to see the starter again.
- The results rows live in a `list "Tests"`; the Pass/Fail/Not run word in each row is
  screen-reader text before the call.
- Python's first run loads Pyodide (about 10 MB) from `/pyodide/`. Those files are copied
  from `node_modules` by `pnpm pyodide:copy`, which `pnpm dev` and `pnpm build` run first. A
  server started some other way may 404 on them, and the run then ends in an error.
- The Python journey allows 60 seconds for the first load; don't lower it.
- The timeout journey takes at least 5 seconds by design.
- Don't assert a 404 status for unknown drills. With Cache Components the page streams, so
  the first request for an unknown id returns 200 with the not-found UI and `noindex`
  (`dynamicParams` is unavailable). Later requests for the same id may return 404 from cache.
- The language picker is `LanguageSelect`, a shadcn Select (Base UI): a `combobox "Language"`
  whose text is the selected language. Click it, then click the `option` by name; the helper
  `pickLanguage` in `e2e/language.ts` does both and checks the result.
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
