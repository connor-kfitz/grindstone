# Home

The landing page at the site root, a dashboard built from the drill files and the progress
saved in this browser's localStorage (key `grindstone:progress`; there are no accounts yet).
The header has the pixel grindstone logo, the app name and a "Random unsolved drill" button (just "Random drill" once
everything is solved; it names the topic, e.g. "Random unsolved loops drill", when a topic
filter is on) that opens a random drill from that pool.
Below it, a Continue card suggests what to do next ("Start here" for a new visitor,
"Continue where you left off", or "Next up"; the card's region carries that name) and links to
that drill in the language still unsolved. It finishes a drill's second language before moving
on, then moves to the next step of the same path. The card also shows the topic path as a rail
("Loops · Step 1 of 10 · 0 done"). An Activity card shows the day streak, one progress bar per
language ("Solved in Python", "Solved in TypeScript"), how many drills are solved in both, and a
16-week heatmap of practice runs (runs whose code differs from the starter and from the last
counted run).
The Drills section has Status and Difficulty filters, topic cards (Loops, Conditionals,
Collections, Strings, Classes) with a Py and a TS bar each that filter the list when pressed,
and one vertical numbered path per topic. Each path marks the first step not yet solved in both
languages as the current step (`aria-current="step"`). Rows show the step number, title,
Python/TypeScript solved marks, and badges: the difficulty only when it isn't easy, then the
tags other than the topic's own. Filters live in the URL (`?topic=loops&difficulty=medium&status=unsolved`).
Every drill page has an "All drills" link back here.
Between those cards and the Drills section, a Problems section lists every problem file as a card
linking to `/problems/<id>`: title, summary, badges (level count, difficulty, tags) and one level
bar per language reading "Not started", "Level N of M" or "Solved", from the `problems` entry of
the saved progress. Problems stay out of the drill counts, filters and Continue card. Every
problem page has a "Home" link back here.

## Sub-features

- `home-open`: opening the site shows the "Grindstone" heading
- `home-brand`: the header shows the pixel grindstone logo, and the page links a favicon, an SVG icon and an Apple touch icon that all load
- `home-drill-list`: the Drills section lists every drill under its topic in step order, with step number, title, solved marks and badges
- `home-open-drill`: clicking a drill in the list opens its drill page
- `home-back-from-drill`: the "All drills" link on a drill page returns to the home page
- `home-start-here`: with no progress, the Continue card says "Start here" and points at step 1 of the loops path in Python
- `home-progress-recorded`: passing a drill's tests updates the Continue card, streak, row marks and topic counts
- `home-continue-language`: the Continue link opens the drill with the suggested language already selected
- `home-activity`: practice runs on consecutive days show as a streak and in the heatmap
- `home-random-drill`: "Random unsolved drill" opens a drill page
- `home-filter-topic`: pressing a topic card filters the list to that topic; "Clear filters" undoes it
- `home-filter-url`: filters are written to the URL and survive a reload; the Random button follows the topic
- `home-path-rail`: each topic's path marks the first unfinished step as the current step
- `home-filter-difficulty`: the Difficulty filter shows only drills of that difficulty
- `home-filter-status`: the Status filter splits solved and unsolved drills
- `home-filter-empty`: filters that match nothing show "No drills match these filters." and a "Clear filters" button
- `home-problems`: the Problems section lists every problem with its level count and a "Not started" bar per language
- `home-problem-progress`: with level 1 passed in TypeScript, the problem's TypeScript bar reads "Level 2 of 4" and the drill count is unchanged
- `home-open-problem`: clicking a problem opens its page, and its "Home" link comes back

## How to get to it (user POV)

- Open the site root: `/`
- From any drill page (`/drills/[id]`), click "All drills" at the top
- From any problem page (`/problems/[id]`), click "Home" at the top

## Driving it with Playwright

Preconditions: baseline only. Each Playwright test starts with empty localStorage. Journeys
that need progress seed it with `page.addInitScript`, building the value with `withRun()`
from `src/lib/helpers.ts`, and only write it when the key is empty so later navigations keep
what the page recorded. Expected drills come from `loadDrills()`, so journeys keep passing as
drills are added.

- **Open.** `pnpm verify --grep home-open` visits `/` and expects a level-1 heading "Grindstone".
- **Brand.** `pnpm verify --grep home-brand` visits `/`, expects the logo (`svg[data-slot="brand-mark"]`,
  decorative so it has no role) to be visible with `shape-rendering="crispEdges"`, and expects the
  head to link exactly `/favicon.ico`, `/icon.svg` and `/apple-icon.png`, each answering 200 with an
  image type. The logo and all three icons are drawn from the 16 × 16 sprite in `src/lib/brand.ts`;
  after changing it, run `pnpm icons` (a unit test fails if `src/app/icon.svg` is stale).
- **Drill list.** `pnpm verify --grep home-drill-list` expects the `region "Drills"` to hold one
  link per drill file and, for each topic, a list named after the topic holding that topic's
  drills in step order. Each link has `href` `/drills/<id>`, the text "Step N" (the number is
  visible, "Step" is screen-reader only), badges matching `drillBadges()` from
  `src/lib/helpers.ts`, and the text "Python not solved".
- **Open a drill.** `pnpm verify --grep home-open-drill` clicks the `for-loop-range` drill's title
  ("Keep a running total in a loop") in the Drills region and expects `/drills/for-loop-range`
  and its level-1 heading.
- **Back from a drill.** `pnpm verify --grep home-back-from-drill` visits
  `/drills/for-loop-range`, clicks "All drills", and expects `/` and the "Grindstone" heading.
- **Start here.** `pnpm verify --grep home-start-here` expects a `region "Start here"` naming
  the first drill from `loadDrills()` (loops step 1, "Loop from 0 up to n") with a
  "Start in Python" link to `/drills/loop-range-basic?lang=python`,
  "0 day streak" in the `region "Activity"`, and two progressbars (Python, TypeScript), each with
  `aria-valuetext` "0 of N drills".
- **Progress recorded.** `pnpm verify --grep home-progress-recorded` solves `for-loop-range` in
  TypeScript on its drill page, clicks "All drills", and expects
  `region "Continue where you left off"` with a "Continue in Python" link, "1 day streak",
  the drill's row reading "TypeScript solved", and the Loops topic card's name ending
  "Python 0, TypeScript 1".
- **Continue language.** `pnpm verify --grep home-continue-language` seeds a failed TypeScript run
  of `dict-invert`, clicks "Continue in TypeScript", and expects `/drills/dict-invert?lang=typescript`
  with the `combobox "Language"` reading "TypeScript".
- **Activity.** `pnpm verify --grep home-activity` seeds one run on each of the last three days and
  expects "3 day streak" and a heatmap `img` named "3 practice runs on 3 days in the last 16 weeks".
- **Random.** `pnpm verify --grep home-random-drill` clicks the button named "Random drill" or
  "Random unsolved drill" and expects a `/drills/<id>` URL and the "All drills" link.
- **Topic filter.** `pnpm verify --grep home-filter-topic` presses the button whose name starts
  with "Loops:", expects `aria-pressed="true"`, only the loops drills, one level-3 heading
  "Loops", and the status "10 of 42 drills" (counts from the drill files). Then
  "Clear filters" (next to the status) restores every drill.
- **Filters in the URL.** `pnpm verify --grep home-filter-url` presses the Loops card, expects
  the URL `/?topic=loops`, reloads, and expects the card still pressed, only the loops drills, and
  a "Random unsolved loops drill" button.
- **Path rail.** `pnpm verify --grep home-path-rail` seeds loops step 1 as solved in both
  languages and expects exactly one link in the Loops list with `aria-current="step"`: step 2.
- **Difficulty filter.** `pnpm verify --grep home-filter-difficulty` clicks "Medium" in the
  `group "Difficulty"` and expects exactly the medium drills.
- **Status filter.** `pnpm verify --grep home-filter-status` seeds `for-loop-range` as solved in
  both languages, clicks "Unsolved" in the `group "Status"` (every other drill), then "Solved"
  (that one drill, reading "Python solved").
- **Empty.** `pnpm verify --grep home-filter-empty` clicks "Solved" with no progress, expects
  "No drills match these filters.", then "Clear filters" restores every drill.
- **Problems.** `pnpm verify --grep home-problems` expects the `region "Problems"` to hold one
  link per problem file from `loadProblems()`, each with `href` `/problems/<id>`, the text
  "N levels" and two progressbars whose `aria-valuetext` ends in ": Not started".
- **Problem progress.** `pnpm verify --grep home-problem-progress` seeds level 1 passed in TypeScript
  with `withProblemRun()`, and expects the bank-system card's `progressbar "TypeScript"` to read
  "TypeScript: Level 2 of 4", its `progressbar "Python"` "Python: Not started", and the Drills
  status still to start with the full drill count.
- **Open a problem.** `pnpm verify --grep home-open-problem` clicks the bank-system card and expects
  `/problems/bank-system` and its level-1 heading, then clicks "Home" and expects `/` with the
  Problems region.
- **Proof.** Each sub-feature saves `artifacts/verify/home/<sub-feature-id>.png` and
  `.aria.yml`, captured after the action.

## Gotchas

- Problem cards are links whose accessible name runs on into the summary, badges and progress
  text, so match them by a name starting with the title (`^Bank system`), and scope progressbar
  locators to a region or card: the Activity card has its own two.

- The dashboard reads localStorage with `useSyncExternalStore`. The server render and the first
  client render show empty progress and a loading Continue card; real values appear right after
  hydration. Assert with auto-retrying `expect`, never a one-off read.
- The heatmap and streak use the browser's local date. The seed helper builds dates in Node's
  local time, which matches because Playwright's browser runs on the same machine.
- Topic cards are shadcn Toggles whose accessible name is a summary like
  "Loops: 0 of 10 solved, Python 0, TypeScript 0". Match them by a name starting with "Loops:".
- The Difficulty and Status filters are ToggleGroups. Clicking the selected button again does
  not clear it. Use `exact: true` for "Solved", since "Unsolved" contains it.
- Filters are read from the URL with `useSearchParams` inside a Suspense boundary, so the
  static HTML shows unfiltered defaults and the filtered list appears after hydration.
- On phones the topic cards scroll sideways in one row; the paths stack in one column.
- The badges are shadcn Badges; locate them in a row with `[data-slot=badge]`.
  The solved marks are not badges, and their text is screen-reader only ("Python solved").
- The first run compiles the page in dev mode and can take several seconds.
