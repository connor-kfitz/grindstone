---
name: verify-grindstone
description: Drive the real Grindstone app in a browser and capture proof (screenshots + ARIA snapshots) that a user-facing feature works. Use after any change to UI, routes, or the drill runner, and before saying such a change is done.
---

# Verify Grindstone

Prove features work by driving the running app like a user, not by reading code.
The feature map in `features/` names every user-facing feature, how a user reaches it,
and exactly how to drive it. Read `features/README.md` first, then the feature file
for whatever changed.

## Launch

`pnpm verify` starts `next dev` on port 3100 through Playwright's `webServer`, or reuses
a server already running on that port. No manual launch is needed.

To explore by hand, start a server yourself with `pnpm dev --port 3100` in the
background and note its process id for cleanup.

## Doctor

Run `pnpm verify:doctor` before driving. It checks that Playwright's Chromium is
installed, that every drill file is valid, and whether a server is already on port 3100.
Fix anything it reports as `FAIL` before continuing.

## Drive

- Every feature: `pnpm verify`
- One feature: `pnpm verify e2e/features/<feature>.spec.ts`
- One sub-feature: `pnpm verify --grep <sub-feature-id>`

Each journey lives in `e2e/features/<feature>.spec.ts`, one `test("<sub-feature-id>: ...")`
per sub-feature. Use roles and accessible names (`getByRole`), not CSS selectors.

When a feature changes or a new one appears, update its feature file and its spec in
the same change. `pnpm check` fails if a page route has no feature file, or if a feature
file's sub-features and its spec's tests disagree.

## Evidence

Every sub-feature saves to `artifacts/verify/<feature>/`:

- `<sub-feature-id>.png`: full-page screenshot of the resulting state
- `<sub-feature-id>.aria.yml`: ARIA snapshot of the page

Capture the state *after* the user action, not just the page before it. After a full
`pnpm verify`, run `pnpm verify:proof`: it fails if any sub-feature in the feature map has
no screenshot or ARIA snapshot, and prints the proof table (CI adds it to the run summary). When reporting,
list each sub-feature ID with passed / failed / skipped and its artifact paths, and
open at least one screenshot to confirm it shows what the test claims. A skipped entry
point is reported as skipped with the reason, never as verified through another path.

## Cleanup

Stop only a server you started yourself, by its process id. Never kill processes by
name. Keep `artifacts/verify/`: it is the proof for review (git-ignored).
