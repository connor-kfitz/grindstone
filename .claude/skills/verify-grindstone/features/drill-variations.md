# Drill variations

Some drills come in several variations: the same exercise with other numbers or words, so the code
has to change too. On those drills the page shows a "New variation" button and "Variation 1 of 6"
next to the Language dropdown; other drills show neither. A drill opens on its original version.
"New variation" moves to the next one in the file's order and wraps around, so every variation comes
up before one repeats. The prompt (with the varying values emphasized), starter code, tests and
reference solution all follow, the editor starts clean, and "Undo new variation" goes back to the
previous variation and its code. The variation is shared by all languages and saved in localStorage
(`grindstone:variation:<id>`); drafts are saved per variation (`grindstone:draft:<id>:<language>`
for the original, with `:<values>` added for the others). Opening a due review from the home page
also moves to the next variation. Results only show on the variation they ran on, and the same code
run on another variation counts as a new attempt. Progress and reviews belong to the drill,
whichever variation was solved.

## Sub-features

- `variation-original`: a drill opens on its original prompt with "Variation 1 of 6" and a "New variation" button, which a drill without variations doesn't have
- `variation-new`: "New variation" changes the prompt and the expected results, and both survive a reload
- `variation-draft`: a new variation starts with the starter code, "Undo new variation" brings back the old one with its code, and each draft stays with its variation
- `variation-results`: results disappear when the variation changes, and code for the old one misses on the new one
- `variation-solution`: "Show a reference solution" shows the current variation's solution and closes when the variation changes
- `variation-review`: a due review opens on the next variation, which survives a reload and is kept when switching language

## How to get to it (user POV)

- On a drill page (`/drills/[id]`) that has variations, e.g. `/drills/loop-count-down`, click "New variation"
- On the home page (`/`), click a due drill in the Reviews card

## Driving it with Playwright

Preconditions: baseline only. Journeys use the `loop-count-down` drill in TypeScript and read its
variations from `loadDrills()`.

- **Original.** `pnpm verify --grep variation-original` opens the drill and expects the original
  prompt, "Variation 1 of 6" and the button, then opens `for-loop-range` and expects no button.
- **New.** `pnpm verify --grep variation-new` clicks "New variation" twice and expects the third
  variation's prompt and first expected result, before and after a reload.
- **Draft.** `pnpm verify --grep variation-draft` pastes code, clicks "New variation", expects the
  starter, clicks "Undo new variation" and expects the original prompt and the code. It then writes
  code on the second variation, reloads, and checks "Reset code" and "Undo reset" stay on it.
- **Results.** `pnpm verify --grep variation-results` passes the original, clicks "New variation" and
  expects "Not run yet", runs the original's solution and expects a miss with "Missed. This drill
  comes back for review tomorrow.", then passes with the second variation's solution.
- **Solution.** `pnpm verify --grep variation-solution` misses twice on the second variation, opens
  the reference solution, and expects that variation's code; after "New variation" it is closed and
  holds the third variation's code.
- **Review.** `pnpm verify --grep variation-review` seeds a due TypeScript review, opens it from the
  Reviews card and expects "Variation 2 of 6" with the starter code; the variation survives a
  reload. Passing it moves the review on 3 days, and picking Python keeps the prompt.
- **Proof.** Each sub-feature saves `artifacts/verify/drill-variations/<sub-feature-id>.png` and
  `.aria.yml`, captured after the action.

## Gotchas

- "New variation" is disabled while tests run.
- Match the button with `exact: true`: "Undo new variation" contains its name.
- Coming back around to a variation starts it clean: its earlier draft in that language is dropped.
- A saved variation that is no longer in the drill file falls back to the original.
