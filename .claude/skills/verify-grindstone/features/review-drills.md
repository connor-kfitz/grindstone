# Review missed drills

A drill whose counted run fails goes on a review schedule for that language and comes back after
1, 3, 7, 14 and 30 days. Passing on or after the due day moves it to the next interval, a miss at
any time starts it over at 1 day, and passing the 30-day review ends the schedule. A pass before the
due day changes nothing, and neither does a run that isn't counted (unchanged starter code, the same
code twice in a row, a syntax error). The home page's Reviews card, between the Continue and Activity
cards and the Problems section, lists up to six due drills, oldest first, each with its language;
with none due it says when the next one comes. A review link opens the drill in that language with
the starter code, offering "Undo reset" if it set a draft aside. On the drill page a "Due for review"
badge sits next to the Language dropdown, and after a run a line under the results says when the
drill comes back. The schedule is the `reviews` entry of the saved progress.

## Sub-features

- `review-none`: with nothing missed, the Reviews card says "No reviews due"
- `review-scheduled`: a miss says "This drill comes back for review tomorrow", and passing right after doesn't move it
- `review-due`: the Reviews card lists due drills oldest first and skips drills that no longer exist
- `review-start`: a review link opens the drill in its language with the starter code, and "Undo reset" brings the old code back
- `review-advanced`: passing a due review says "This drill comes back in 3 days" and clears it from the card

## How to get to it (user POV)

- On the home page (`/`), the Reviews card; click a due drill to start it
- On a drill page (`/drills/[id]`), run code that fails a test

## Driving it with Playwright

Preconditions: baseline only. Journeys that need a due review seed the progress with misses dated
in the past, built with `withRun()` from `src/lib/helpers.ts`, and write it only when the key is empty.

- **None due.** `pnpm verify --grep review-none` visits `/` and expects the `region "Reviews"` to
  hold the heading "No reviews due" and no links.
- **Scheduled.** `pnpm verify --grep review-scheduled` opens `for-loop-range` in TypeScript, runs the
  starter (no review line), runs a wrong answer and expects "Missed. This drill comes back for review
  tomorrow.", then runs the reference solution and expects "This drill comes back for review
  tomorrow." Back on `/`, the card says "Next one tomorrow".
- **Due.** `pnpm verify --grep review-due` seeds misses 5, 3 and 1 days old, the oldest for a drill
  id with no file, and expects "2 reviews due today" and two links, the 3-day-old one first.
- **Start.** `pnpm verify --grep review-start` seeds due reviews of one drill in both languages plus a
  solved TypeScript draft, opens the Python review, goes back, opens the TypeScript one, and expects
  the `combobox "Language"` to follow, the "Due for review" badge and the starter code. "Undo reset"
  restores the draft, which survives a reload.
- **Advanced.** `pnpm verify --grep review-advanced` opens a due review, passes it, and expects
  "Review passed. This drill comes back in 3 days.", no badge, and "No reviews due" on `/`.
- **Proof.** Each sub-feature saves `artifacts/verify/review-drills/<sub-feature-id>.png` and
  `.aria.yml`, captured after the action.

## Gotchas

- Review links carry `&review=1`. The drill page acts on it once and removes it from the URL, so a
  reload doesn't clear the editor again.
- Next keeps recently visited pages mounted, so a drill page opened twice keeps its state. The
  language comes from the review link each time, not from what the page last showed.
- Due dates are local calendar days. Seed with local dates; a journey running across midnight can
  see a day's difference.
- A run stopped by the 5-second limit isn't recorded at all, so it never schedules a review.
