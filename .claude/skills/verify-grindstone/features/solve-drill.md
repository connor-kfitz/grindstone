# Solve a drill

The drill page shows one drill's title, difficulty, tags and prompt above a code box
prefilled with starter code. The user picks Python or TypeScript, writes a solution, and
clicks "Run tests". The code runs in a Web Worker in the browser, and the Results section
reports how many tests passed, with each call, its expected value and what the code returned.
Code that runs longer than 5 seconds is stopped with a message about infinite loops.

## Sub-features

- `drill-open`: opening a drill shows its title, prompt and Python starter code
- `drill-tab-indents`: Tab in the code box indents; Esc then Tab leaves the box
- `drill-run-fail`: running the TypeScript starter code reports "1 of 3 tests passed" with failing rows
- `drill-run-pass-typescript`: running the TypeScript reference solution reports "All 3 tests passed"
- `drill-run-pass-python`: running the Python reference solution reports "All 3 tests passed"
- `drill-run-timeout`: an infinite loop is stopped after 5 seconds with an infinite-loop message
- `drill-not-found`: an unknown drill id shows the not-found page, marked `noindex`

## How to get to it (user POV)

- Open a drill by its id: `/drills/[id]`, e.g. `/drills/for-loop-range`
- Click a drill in the Drills list on the home page (`/`); see [Home](./home.md)

## Driving it with Playwright

Preconditions: baseline only. Every journey uses the `for-loop-range` drill and reads its
reference solutions from `drills/for-loop-range.json`.

- **Open.** `pnpm verify --grep drill-open` visits `/drills/for-loop-range` and expects a
  level-1 heading "Sum a range with a step", the prompt text, and the Code textbox
  containing `def sum_range`.
- **Tab indents.** `pnpm verify --grep drill-tab-indents` clears the Code textbox, presses
  Tab and types `x`, and expects the value `    x` with focus still in the box. Then it
  presses Escape and Tab and expects the "Run tests" button to be focused.
- **Fail.** `pnpm verify --grep drill-run-fail` clicks "TypeScript" in the Language
  radiogroup, expects the TypeScript radio to be checked, clicks
  "Run tests" and expects the status "1 of 3 tests passed" and a row starting
  `Fail: sumRange(0, 5, 1)`.
- **Pass in TypeScript.** `pnpm verify --grep drill-run-pass-typescript` picks
  TypeScript the same way, fills the Code textbox with the reference solution, runs, and expects
  "All 3 tests passed".
- **Pass in Python.** `pnpm verify --grep drill-run-pass-python` fills the Python reference
  solution, runs, sees "Loading Python…" or skips straight to the result, and expects
  "All 3 tests passed".
- **Timeout.** `pnpm verify --grep drill-run-timeout` fills TypeScript
  `function sumRange() { while (true) {} }`, runs, and expects the status
  "Stopped after 5 seconds. Check for an infinite loop." Run tests is enabled again.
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
- The language picker is a React Aria RadioGroup. Its native radio inputs are visually
  hidden under their labels, so `getByRole("radio").check()` retries until it times out.
  Click the visible option text inside the radiogroup, then assert the radio is checked.
