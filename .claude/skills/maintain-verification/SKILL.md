---
name: maintain-verification
description: Audit and repair the Grindstone feature map so it matches the real app. Re-drives every feature and reports each as clean, changed, or blocked. Use periodically, after large UI changes, or when pnpm verify starts failing for reasons unrelated to a change.
---

# Maintain the verification map

Keeps `.claude/skills/verify-grindstone/` honest: every feature file must describe how
the app really behaves today, and every journey must still produce proof.

## Scope

Edit only `.claude/skills/verify-grindstone/**` and `e2e/features/**`. Never change
product code here: if the app is wrong, report it and stop.

## Steps

1. **Read.** Read `features/README.md` and every feature file. List the page routes
   under `src/app/**/page.tsx` and compare them to the routes the feature files mention.
2. **Doctor.** Run `pnpm verify:doctor`.
3. **Drive everything.** Run `pnpm verify` once. Every sub-feature must run at least once.
4. **Classify each feature** as exactly one of:
   - **clean**: journey passed and the feature file still matches the app.
   - **changed**: the app changed (new route, renamed button, new sub-feature). Update the
     feature file and its spec, rerun until it passes, and keep the new proof.
   - **blocked**: the journey can't run. Record the command tried and the concrete
     unmet precondition. Don't mark it verified.
5. **Check consistency.** Run `pnpm check`. It fails if a route lacks a feature file or a
   feature file's sub-features disagree with its spec.
6. **Report** a table: feature, outcome, sub-features run, artifact paths, and for
   blocked features the reason. Never weaken a journey to turn a failure into "clean".
