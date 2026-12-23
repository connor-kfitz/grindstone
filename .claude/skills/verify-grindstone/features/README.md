# Grindstone verification map

Every user-facing feature of Grindstone, from the user's point of view: what exists,
how a user reaches it, and what proves it works.

## Baseline preconditions

- Drill files in `drills/` and problem files in `problems/` are valid (`pnpm verify:doctor`, `pnpm validate:drills`).
- The app runs on `http://localhost:3100` (started or reused by `pnpm verify`).
- No signed-in state exists yet: every page is public. Progress lives in the browser's
  localStorage, and each Playwright test starts with it empty.

## Driving conventions

- Journeys are Playwright specs in `e2e/features/<feature>.spec.ts`.
- One test per sub-feature, titled `<sub-feature-id>: <what the user sees>`.
- Locate elements by role and accessible name.
- UI controls are shadcn components on Base UI. Toggles are buttons: click them by role and
  name, then assert `aria-pressed`. The language picker is a Select: use `pickLanguage` from
  `e2e/language.ts`. Never `force`.

## Proof and skip reporting

- Proof is the screenshot and ARIA snapshot in `artifacts/verify/<feature>/`, named by
  sub-feature ID, showing the state after the user action.
- A feature is verified only when every sub-feature has passing proof.
- Never weaken a journey to make it pass. If it can't be reached, report it as blocked
  with the command tried and the unmet precondition.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible
behavior, then exactly four H2 sections in this order:

1. `Sub-features`: one line each, `` - `id`: description ``
2. `How to get to it (user POV)`: every entry point, with each route as `` `/path` ``
3. `Driving it with Playwright`: preconditions, then each action with its exact command
   and the result to observe
4. `Gotchas`: traps that waste or invalidate a run

## Features

- [Home](./home.md): the dashboard: Continue card, activity, topic filters and the drill list.
- [Solve a drill](./solve-drill.md): the drill page, where code runs against the tests.
- [Drill variations](./drill-variations.md): the same drill with different numbers or words, from "New variation" or a due review.
- [Review missed drills](./review-drills.md): missed drills coming back on a schedule, on the home and drill pages.
- [Flash mode](./flash-mode.md): five drills against a 60-second clock, then a summary.
- [Solve a problem](./solve-problem.md): the problem page, where one class grows across levels.
