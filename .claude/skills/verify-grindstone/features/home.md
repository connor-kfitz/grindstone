# Home

The landing page at the site root, a dashboard built from the drill files and the progress
saved in this browser's localStorage (key `grindstone:progress`; there are no accounts yet).
The header has the app name and a "Random drill" button that opens a random unsolved drill.
Below it, a Continue card suggests what to do next ("Start here" for a new visitor,
"Continue where you left off", or "Next up") and links to that drill in the language still
unsolved. An Activity card shows the day streak, how many drills are solved in both
languages, and a 16-week heatmap of runs. Topic cards (Loops, Conditionals, Collections,
Strings, Classes) show solved counts per topic and language and filter the list when pressed.
The Drills section groups drills by topic as numbered paths (each drill has a `step` within its
topic, and the list and the Continue card follow that order), shows each drill's step number,
Python/TypeScript solved marks, difficulty and tags, and has Difficulty and Status filters. Every drill page has an
"All drills" link back here, and every run of the tests on a drill page is recorded.

## Sub-features

- `home-open`: opening the site shows the "Grindstone" heading
- `home-drill-list`: the Drills section lists every drill under its topic in step order, with step number, title, solved marks, difficulty and tags
- `home-open-drill`: clicking a drill in the list opens its drill page
- `home-back-from-drill`: the "All drills" link on a drill page returns to the home page
- `home-start-here`: with no progress, the Continue card says "Start here" and points at step 1 of the loops path in Python
- `home-progress-recorded`: passing a drill's tests updates the Continue card, streak, row marks and topic counts
- `home-continue-language`: the Continue link opens the drill with the suggested language already selected
- `home-activity`: runs on consecutive days show as a streak and in the heatmap
- `home-random-drill`: "Random drill" opens a drill page
- `home-filter-topic`: pressing a topic card filters the list to that topic; "Clear topic" undoes it
- `home-filter-difficulty`: the Difficulty filter shows only drills of that difficulty
- `home-filter-status`: the Status filter splits solved and unsolved drills
- `home-filter-empty`: filters that match nothing show "No drills match these filters." and a "Clear filters" button

## How to get to it (user POV)

- Open the site root: `/`
- From any drill page (`/drills/[id]`), click "All drills" at the top

## Driving it with Playwright

Preconditions: baseline only. Each Playwright test starts with empty localStorage. Journeys
that need progress seed it with `page.addInitScript`, building the value with `withRun()`
from `src/lib/helpers.ts`, and only write it when the key is empty so later navigations keep
what the page recorded. Expected drills come from `loadDrills()`, so journeys keep passing as
drills are added.

- **Open.** `pnpm verify --grep home-open` visits `/` and expects a level-1 heading "Grindstone".
- **Drill list.** `pnpm verify --grep home-drill-list` expects the `region "Drills"` to hold one
  link per drill file and, for each topic, a list named after the topic holding that topic's
  drills in step order. Each link has `href` `/drills/<id>`, the text "Step N" (the number is
  visible, "Step" is screen-reader only), badges reading the difficulty then each tag, and the
  text "Python not solved".
- **Open a drill.** `pnpm verify --grep home-open-drill` clicks the `for-loop-range` drill's title
  ("Keep a running total in a loop") in the Drills region and expects `/drills/for-loop-range`
  and its level-1 heading.
- **Back from a drill.** `pnpm verify --grep home-back-from-drill` visits
  `/drills/for-loop-range`, clicks "All drills", and expects `/` and the "Grindstone" heading.
- **Start here.** `pnpm verify --grep home-start-here` expects a `region "Start here"` naming
  the first drill from `loadDrills()` (loops step 1, "Loop from 0 up to n") with a
  "Start in Python" link to `/drills/loop-range-basic?lang=python`,
  "0 day streak" in the `region "Activity"`, and a progressbar with
  `aria-valuetext` "0 of N drills".
- **Progress recorded.** `pnpm verify --grep home-progress-recorded` solves `for-loop-range` in
  TypeScript on its drill page, clicks "All drills", and expects
  `region "Continue where you left off"` with a "Continue in Python" link, "1 day streak",
  the drill's row reading "TypeScript solved", and the Loops topic card reading "Py 0 · TS 1".
- **Continue language.** `pnpm verify --grep home-continue-language` seeds a failed TypeScript run
  of `dict-invert`, clicks "Continue in TypeScript", and expects `/drills/dict-invert?lang=typescript`
  with the TypeScript language button pressed.
- **Activity.** `pnpm verify --grep home-activity` seeds one run on each of the last three days and
  expects "3 day streak" and a heatmap `img` named "3 runs on 3 days in the last 16 weeks".
- **Random.** `pnpm verify --grep home-random-drill` clicks "Random drill" and expects a
  `/drills/<id>` URL and the "All drills" link.
- **Topic filter.** `pnpm verify --grep home-filter-topic` presses the button whose name starts
  with "Loops:", expects `aria-pressed="true"`, only the loops drills, one level-3 heading
  "Loops", and the status "10 of 42 drills" (counts from the drill files). Then
  "Clear topic" restores every drill.
- **Difficulty filter.** `pnpm verify --grep home-filter-difficulty` clicks "Medium" in the
  `group "Difficulty"` and expects exactly the medium drills.
- **Status filter.** `pnpm verify --grep home-filter-status` seeds `for-loop-range` as solved in
  both languages, clicks "Unsolved" in the `group "Status"` (every other drill), then "Solved"
  (that one drill, reading "Python solved").
- **Empty.** `pnpm verify --grep home-filter-empty` clicks "Solved" with no progress, expects
  "No drills match these filters.", then "Clear filters" restores every drill.
- **Proof.** Each sub-feature saves `artifacts/verify/home/<sub-feature-id>.png` and
  `.aria.yml`, captured after the action.

## Gotchas

- The dashboard reads localStorage with `useSyncExternalStore`. The server render and the first
  client render show empty progress and a loading Continue card; real values appear right after
  hydration. Assert with auto-retrying `expect`, never a one-off read.
- The heatmap and streak use the browser's local date. The seed helper builds dates in Node's
  local time, which matches because Playwright's browser runs on the same machine.
- Topic cards are shadcn Toggles whose accessible name is a summary like
  "Loops: 0 of 10 solved, Python 0, TypeScript 0". Match them by a name starting with "Loops:".
- The Difficulty and Status filters are ToggleGroups. Clicking the selected button again does
  not clear it. Use `exact: true` for "Solved", since "Unsolved" contains it.
- The difficulty and tags are shadcn Badges; locate them in a row with `[data-slot=badge]`.
  The solved marks are not badges, and their text is screen-reader only ("Python solved").
- The first run compiles the page in dev mode and can take several seconds.
