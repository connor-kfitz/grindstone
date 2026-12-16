## What changed

<!-- One feature per PR. Name it, or say "no user-facing feature". -->

Feature:

## Proof

CI checks these; the reviewer opens the proof.

- `check`: `pnpm check`, build, every e2e journey, and `pnpm verify:proof`. The run's
  **Summary** tab lists each sub-feature with its ARIA snapshot; screenshots are in its
  `verification-evidence` artifact.
- `scope`: at most 400 changed lines and one feature, unless labeled `large-pr` or `multi-feature`.

## Reviewer

- [ ] Opened the screenshots for the changed feature and they show what the tests claim
- [ ] Read the diff
