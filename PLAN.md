# Grindstone: Plan

A practice app for building coding muscle memory: quick syntax drills in Python 3 and
TypeScript first, then multi-level OOP problems, then a community problem library.

## Phases

### Phase 1: Syntax drills (MVP, built for me first) (in progress)

- [x] 30 handwritten drills: loops (for/while, ranges, steps, reverse, break/continue, nested),
      conditionals, collections (lists, dicts, sets), string ops, classes (add fields/methods)
- [x] Each drill exists in **both Python and TypeScript**, solvable side by side
- [x] Drills form a numbered **path per topic** with literal titles ("Loop backwards",
      "Store constructor arguments as fields"): step 1 is the bare syntax, later steps build on it.
      The Classes path grows one `Dog` class a step at a time, graded by a hidden `check`
      so the editor holds only the class
- [x] Run → test → pass/fail loop, with per-test results and a timeout for infinite loops
- [x] Code editor (Monaco), self-hosted from `/monaco/vs/`
- [x] Python syntax errors as editor markers (Pyodide `compile()` in its own worker, see Editor diagnostics)
- [x] Code runs in the browser: Pyodide (Python) and the TypeScript compiler (TS) in Web Workers
- [x] Problems stored as files in the repo (JSON/Markdown). No database yet.
- [x] Home page lists the drills; each drill links back
- [ ] Goal: use it daily for 2 weeks before building Phase 2

### Phase 2: Learning features

- [x] **Spaced repetition**: drills you miss come back on an Anki-style schedule, per language,
      after 1, 3, 7, 14 and 30 days (`nextReview` in `src/lib/helpers.ts`, saved under `reviews`
      in progress). A due pass moves to the next interval, a miss starts over, and an early pass
      changes nothing. The home page's Reviews card lists what's due
- [x] **Parameterized drills**: a drill file can declare `parameters`, use them as `{{name}}` in its
      text and code, and list `variations` with the results each one expects. "New variation" steps
      through them, and a due review opens on the next one. Every variation's reference solution
      must pass in every language, and no two may expect the same results. Seven drills use it
- [x] **Timed flash mode**: 60 seconds per drill. `/flash` runs five drills in one language: due
      reviews, then solved drills, then new ones (`flashDrills` in `src/lib/helpers.ts`). Each drill
      records one result, a pass or a miss that schedules a review, and drafts aren't touched
- [ ] **Hint ladder**: nudge → concept name → syntax skeleton → full solution (each hint lowers the score)
- [ ] **Mistake journal**: logs errors automatically and turns them into flashcards
- [ ] Accounts + progress tracking (Postgres via Neon or Supabase)

### Phase 3: OOP / interview problems (done, ahead of Phase 2)

- [x] **Progressive problems**: level 1 → 4, requirements grow
      (e.g. bank system → transfers → scheduled payments → account merging)
  - [x] Problem files in `problems/`, checked by a Zod schema: each level adds a prompt, the
        methods it introduces and its tests. A test is a call sequence on one fresh instance
        (`deposit(2, "alice", 100)` → `100`), written once in camelCase and called in
        snake_case for Python, so there is no hand-written check per language
  - [x] Runner for both languages (`src/lib/problem-runner.ts`): runs every test up to the
        chosen level, stops a test at its first wrong step, and reports each step. Every
        problem's reference solution must pass every level in both languages
  - [x] First problem: `bank-system` (accounts → transfers and top spenders → scheduled
        payments → merges)
  - [x] Problem page `/problems/[id]`: one editor grows across levels; passing level N unlocks
        level N + 1 (per language, saved under `problems` in progress), and earlier levels'
        tests keep running so a regression shows
  - [x] Problems section on the home page, separate from the drill paths and their counts
  - [x] More problems: `key-value-store`, `cloud-storage` and `task-scheduler`
- [x] Multi-file solutions: file tabs and imports between files. A problem lists each language's
      files and its entry file; TypeScript runs through a small CommonJS loader in the worker,
      Python imports from files written to Pyodide's file system. First user: `task-scheduler`

### Phase 4: Community

- [ ] **Problem upload**: members write and submit their own problems (see Backlog)
- [ ] Upvotes, "verified" badge for problems whose reference solution passes its own tests
- [ ] Forks/remixes of problems
- [ ] Weekly challenges
- [ ] Server-side runner for verified submissions (Judge0, Piston, or Vercel Sandbox)

### Phase 5: Frontend, backend and database tracks

- [ ] Component-building and API-design problems (needs a new grading approach)
- [ ] **Postgres practice**: SQL drills on a small seeded schema per path, in the same
      step-by-step format (`SELECT` and `WHERE` → joins → `GROUP BY` / `HAVING` → subqueries and
      CTEs → window functions → `INSERT` / `UPDATE` / upserts → indexes and reading `EXPLAIN`)
  - Runs in the browser like the other languages: PGlite (Postgres compiled to WASM) in a Web
    Worker, so no server and no shared database to protect
  - Graded by comparing result sets with the reference query's (order only matters when the
    drill asks for `ORDER BY`); write drills check the table's state afterwards
  - SQL becomes a third language in the language registry, so the dropdown, marks and progress
    pick it up; SQL drills live in their own paths since most Python/TS drills have no SQL form

### Phase 6: RPG progression

Keep it simple: an XP bar that unlocks characters, not a game. No stats, combat or inventory.

- [ ] **XP and levels**: counted runs and first solves earn XP (more for a drill's first pass
      in a language, less for repeats); an XP bar and level show in the header. XP is computed
      from the saved progress, not stored separately, so it can't drift and can be rebalanced
- [ ] **Pick a class**: on first visit choose a starting class (e.g. warrior, mage, rogue, ranger);
      it only changes how your character looks. Original designs, not characters from existing games
- [ ] **Unlock characters**: new characters and outfits at level milestones, shown on a small
      roster page with locked slots and the level each one needs
- [ ] **Generated sprites**: pixel sprites on the same 16 × 16 / 32 × 32 grid as the logo, built
      from layers (body, class outfit, weapon, level accessory) plus palette swaps, so each class
      and tier is a combination rather than hand-drawn art. Reuses the logo pipeline
      (`src/lib/brand.ts` rows, the `pixelArt*` helpers, `pnpm icons`-style generation into files)
- [ ] Level-up moment after a passing run (sprite preview and what it unlocked), kept quiet
      enough not to slow the drill loop
- [ ] Saved with progress: localStorage first, then the account once Phase 2 adds accounts

### Later: optional AI help

- [ ] Explain my error, review my OOP design, generate drills targeting my weak spots

## Backlog

- [ ] **Problem upload**: authoring form (prompt, starter code per language, test cases,
      reference solution, tags, difficulty) → auto-validate that the reference solution passes
      → moderation queue → published. Guard against problems pasted from other sites.
- [ ] Python type checking in the editor (Pyright in a Web Worker), beyond syntax errors
- [ ] Offline support (PWA). Browser execution makes this nearly free.
- [ ] Side-by-side "translate" mode: solve in Python, then rewrite in TS

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript, pnpm |
| UI | shadcn/ui (Base UI, `base-nova`, neutral, dark mode only) with Tailwind v4; tokens in `src/app/globals.css`, components in `src/components/ui/` |
| Editor | Monaco (`@monaco-editor/react`), the editor inside VS Code |
| Python runtime | Pyodide in a Web Worker |
| TS runtime | `typescript` (or `esbuild-wasm`) in a Web Worker → run the emitted JS |
| Data (Phase 2+) | Postgres (Neon/Supabase) + Drizzle |
| Hosting | Vercel |

### Editor diagnostics

- **TypeScript**: Monaco ships the TS language service, so you get red squiggles, type
  errors, autocomplete, and hover types out of the box, like VS Code.
- **Python**: Monaco only highlights Python syntax by default. Plan:
  1. MVP: run Pyodide's `compile()` on keystroke (debounced) → syntax errors become
     editor markers
  2. Later: Pyright in a Web Worker for real type checking and autocomplete

## Trust workflow

Agent-written code is untrusted until deterministic checks pass. Human review is the
last line of defense, not the first. A rule that only lives in prose is a suggestion; a rule
the tooling enforces is a guarantee, so conventions get turned into lint rules, tests and hooks.

Layers, bottom to top:

1. **Constraints**: strict TypeScript, my conventions as ESLint *rules*, banned patterns
2. **Verification**: typecheck + lint + tests, run automatically on every change, plus
   runtime verification: the agent drives the real app and brings back proof
3. **Documentation**: `CLAUDE.md` + `code-conventions.md`
4. **Human review**: I read every diff. No commit or push without my say-so.

### Setup checklist

**Done**

- [x] Strict TypeScript (`strict: true`)
- [x] `CLAUDE.md`: git rules (no commit/push without permission), "checks must pass before done"
- [x] `code-conventions.md` carried over from `qa-pov`
- [x] ESLint with Next.js rules + `@stylistic/jsx-tag-spacing`

**Layer 1: Constraints** (done)

- [x] Stricter `tsconfig`: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
      `noImplicitOverride`, `noFallthroughCasesInSwitch`
- [x] Port conventions into lint (table below)
- [x] Custom ESLint rule: no semicolon after `}`, with its own tests
- [x] Banned patterns: no `any`, no non-null `!`, no `@ts-ignore` (use `@ts-expect-error`
      with a reason), no `console.log` in `src/`, no `eslint-disable` without a description
- [x] Restrict `useEffect` for data fetching (lint rule pointing to server components / a hook)
- [x] Zod schema for drill/problem files, so a malformed problem fails the build

**Layer 2: Verification** (done)

- [x] Vitest for unit tests (helpers, drill loader, test runner logic)
- [x] `pnpm check` script: `next typegen && tsc --noEmit`, `eslint`, `vitest run`
- [x] Drill validation test: every drill's reference solution passes its own tests in
      both languages (the same check later used for community uploads)
- [x] Playwright set up; journeys live in `e2e/features/` (`pnpm test:e2e`, `pnpm verify`)
- [x] Playwright journey: open a drill, type a solution, run it, see "pass"
- [x] Claude Code hooks (`.claude/settings.json`): lint/format the file after each edit;
      run `pnpm check` before the agent can finish a turn
- [x] Git pre-commit hook (lefthook) running `pnpm check`
- [x] GitHub Actions CI running `pnpm check` + build + e2e on every PR
- [x] Runtime verification skill + feature map (see below): `verify-grindstone` skill,
      `pnpm verify` / `pnpm verify:doctor`, proof in `artifacts/verify/`, seeded with the home page
- [x] Add the drill-page feature (`solve-drill.md` + `e2e/features/solve-drill.spec.ts`)
- [x] Every new user-facing feature adds or updates its feature file in the same PR
      (enforced: `pnpm check` fails if a route has no feature file or a feature file and its spec disagree)
- [x] Periodic feature map upkeep: `maintain-verification` skill re-drives every feature and
      reports clean / changed / blocked

**Layer 3: Documentation** (done)

- [x] Keep `CLAUDE.md` short; point to `code-conventions.md` and this plan
      (enforced: `scripts/docs/docs.test.ts` caps it at 50 lines, requires both pointers, and
      fails if `CLAUDE.md`, `AGENTS.md` or `README.md` names a file that doesn't exist)
- [x] Whenever a review catches the same mistake twice, add a lint rule or test,
      not just another line in the docs (the rule is in `CLAUDE.md` → Recurring mistakes)
- [x] `code-conventions.md` is a short table (convention → rule) plus the judgment calls lint
      can't check. Autofixed style needs no prose, and lint messages explain themselves, so agents
      only read it when deciding where code goes. The docs test fails if a row names no rule or a
      rule that isn't switched on
- [x] Close the prose-only gaps: `grindstone/no-comments` (only tooling directives with a
      reason are allowed) and `no-restricted-imports` keeping `src/lib/helpers.ts` browser-safe

**Layer 4: Human review** (done)

- [x] Small PRs, one feature each, so diffs stay readable (enforced: the `scope` workflow
      fails a PR over 400 changed lines or touching more than one feature, unless it's labeled
      `large-pr` or `multi-feature`; `scripts/review/pr-scope.ts`)
- [x] Review proof, not just code: each UI PR includes the screenshots / snapshots its
      feature file says to capture (enforced: `pnpm verify:proof` runs in CI after the e2e
      journeys, fails if any sub-feature lacks its screenshot or ARIA snapshot, and writes the
      proof table to the run summary; the PR template asks the reviewer to open it)
- [x] Branch protection on `main`: PRs required, `check` and `scope` must pass before merge
      (settings in `.github/branch-protection.json`; apply with
      `gh api -X PUT repos/connor-kfitz/grindstone/branches/main/protection --input .github/branch-protection.json`)

### Runtime verification: feature map

From Lauren Tan's talk "All Code Is Slop (Except Mine)" and the `create-verification-skill`
in pstack (`github.com/cursor/plugins`, folder `pstack`). The agent runs the real app itself (dev
server + Chrome DevTools / Playwright) and returns evidence, so review shifts from reading
every line to checking proof.

A **feature map** is a site map of the app's features from the user's point of view:
what features exist → how users reach them → what proves they work. It gives the agent
and me shared names for things ("the run button in the drill editor", not "the thingy").

Layout (Markdown, not YAML):

```
.claude/skills/verify-grindstone/
  SKILL.md              Launch, Doctor (health check), Drive, Evidence, Cleanup
  features/
    README.md           baseline state, driving conventions, proof rules, list of features
    solve-drill.md      one file per user-facing feature
    browse-drills.md
```

Each feature file: an H1 title, one paragraph on the user-visible behavior, then exactly
these sections:

1. **Sub-features**: short IDs, e.g. `drill-open`, `drill-run-pass`, `drill-run-fail`
2. **How to get to it (user POV)**: every entry point a user has
3. **Driving it with Playwright**: preconditions, then each user action paired with the exact
   command and the result to observe, plus where screenshots / snapshots get saved
4. **Gotchas**: traps that waste or invalidate a run (e.g. Pyodide's first load is slow)

Rules:

- A feature counts as verified only with captured proof of the action *and* the resulting
  state, labeled with the sub-feature ID. A skipped entry point is reported as skipped,
  never as verified another way.
- Never weaken a journey to make it pass.
- Start with the top 3-5 features. Prove the skill by running it once end to end before
  calling it done.

### Conventions to lint rules

The mapping lives in the table in `code-conventions.md`, and `scripts/docs/docs.test.ts` checks
it against the live ESLint config.
