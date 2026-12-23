# Flash mode

Five drills in one language, 60 seconds each, starting from the starter code. The page explains the
rules and has a Language dropdown and a Start button. A session takes due reviews first (oldest due
first), then drills already solved in that language (longest since the last run first), then unsolved
ones in path order. A drill with variations shows a random one other than the drill page's. The clock
starts once the editor is on screen and, for Python, once Python has loaded. Failed runs can be fixed
and rerun until time is up. A pass stops the clock and offers "Next drill". When time runs out the
editor locks, a reference solution can be opened, and the session waits for "Next drill"; a run
started before that still counts. The summary lists each drill as passed (with its time) or missed,
linking to its drill page. Each drill records one result: a pass counts like a normal run, running
out of time schedules a review for tomorrow, and it adds an attempt and activity only if the code was
changed. The Continue card's place in the path, saved drafts and the drill page's variation stay as
they were. Leaving the page or reloading ends the session: the drill on screen isn't recorded, unless
it was already solved or missed.

## Sub-features

- `flash-open`: "Flash mode" on the home page opens the rules, a Language dropdown and Start
- `flash-pass`: a failed run can be fixed in time; the pass stops the clock and is the only thing recorded
- `flash-timeout`: at 0:00 the drill is missed, the editor locks, the solution can be shown, and the session waits
- `flash-last-second`: a run started before time ran out counts even if it finishes after
- `flash-order`: due reviews come first, then solved drills, then new ones
- `flash-summary`: the session ends with passed and missed drills, each linking to its drill page
- `flash-drafts`: flash mode shows another variation and leaves the saved draft and variation alone
- `flash-python-ready`: the clock stays at 1:00 until Python has loaded
- `flash-leave`: leaving or reloading ends the session and keeps the drills already finished

## How to get to it (user POV)

- On the home page (`/`), click "Flash mode" at the top
- Open `/flash`

## Driving it with Playwright

Preconditions: baseline only. Journeys fake the page's time with `page.clock.install()` before the
first `goto`, then jump with `page.clock.fastForward()`, so none waits a real minute. Seeds are written
once per test, and saved progress is read back with `parseProgress()`.

- **Open.** `pnpm verify --grep flash-open` clicks the link "Flash mode" on `/` and expects `/flash`,
  "5 drills, 60 seconds each.", the `combobox "Language"` and an enabled "Start".
- **Pass.** `pnpm verify --grep flash-pass` starts in TypeScript, runs a wrong answer ("0 of 3 tests
  passed"), jumps 20 seconds, runs the solution, and expects "Solved in N seconds", a focused
  "Next drill" and a stopped `timer "Time left"`. Progress holds one attempt, one activity and no
  review. "Next drill" opens the second drill with a fresh clock.
- **Timeout.** `pnpm verify --grep flash-timeout` jumps to 30 and 10 seconds left (each announced in a
  live region), then to 0:00. It expects "Time's up. This drill comes back for review tomorrow." to have
  focus, "Run tests" disabled, a paste to change nothing, and the solution to open. Ten minutes later the
  same drill is still shown. Progress holds a review but no attempt or activity.
- **Last second.** `pnpm verify --grep flash-last-second` pastes a solution that spins for 4 seconds,
  pauses the clock, runs it with 2 or 3 seconds left, moves the clock past zero, and expects "Time's up. Finishing your
  last run…" and then "Solved in N seconds".
- **Order.** `pnpm verify --grep flash-order` seeds two due reviews and a solved drill, and lets each
  drill run out to see the titles in order.
- **Summary.** `pnpm verify --grep flash-summary` passes the first drill, misses the rest, and expects
  "1 of 5 passed" and five links. Back from a drill page shows the summary again; "Done" and then
  "Flash mode" starts over.
- **Drafts.** `pnpm verify --grep flash-drafts` seeds a draft on variation 2 of `loop-count-down` and a
  due review, solves whichever other variation appears, and expects the draft and variation unchanged
  and the review moved to the next interval.
- **Python.** `pnpm verify --grep flash-python-ready` holds back `/pyodide/` requests, expects "The clock
  starts when Python is ready." and 1:00 two minutes later, then releases them and solves the drill.
- **Leave.** `pnpm verify --grep flash-leave` passes one drill, goes Home during the second, comes back to
  the start screen, starts again, reloads, and expects only the first drill in the progress.
- **Proof.** Each sub-feature saves `artifacts/verify/flash-mode/<sub-feature-id>.png` and `.aria.yml`,
  captured after the action.

## Gotchas

- `page.clock` fakes time in the page only. Workers run on real time, so code that spins in the runner
  really spins, while the page's 5-second run limit follows the faked clock.
- Jumping the clock while a run is in flight can trigger that 5-second limit. Wait for the result first,
  or jump less than 5 seconds.
- With the clock paused, use `fastForward()`, not `runFor()`: each tick schedules the next after React
  renders, so `runFor()` can finish before the last tick exists and the countdown stays stuck.
- The clock bar takes a real second to shrink after a jump, so journeys ask for reduced motion to get
  screenshots with the right width.
- Next keeps visited pages mounted. The page resets an unfinished session when it is hidden, and is keyed
  on `bfcacheId`, so a link to it starts over while Back returns to the summary.
- An infinite loop in Python stops the runner, and Python then reloads in the background while the clock
  keeps going.
