# Code Conventions

ESLint enforces these, and the edit hook auto-fixes most of them, so there's no need to read
this before writing code. Read it when deciding where new code goes. `scripts/docs/docs.test.ts`
fails if a rule in the table isn't switched on.

## Enforced by lint

| Convention | Rule |
|---|---|
| Named types and interfaces live in `src/types/*.types.ts` | `no-restricted-syntax` |
| `import type` for types | `@typescript-eslint/consistent-type-imports` |
| `src/lib/helpers.ts` is pure and browser-safe: no Node built-ins, React, Next or other `@/lib/` modules | `no-restricted-imports` |
| No semicolon right after `}`, semicolons everywhere else | `grindstone/brace-semicolons` |
| Default imports, blank line, then `{ }` imports; each group sorted packages → `@/` → relative | `grindstone/import-order`, `sort-imports` |
| No trailing commas | `@stylistic/comma-dangle` |
| No space before `/>` in self-closing JSX | `@stylistic/jsx-tag-spacing` |
| No comments, except tooling directives that give a reason | `grindstone/no-comments`, `@eslint-community/eslint-comments/require-description`, `@typescript-eslint/ban-ts-comment` |
| No `any`, no non-null `!`, no `@ts-ignore` | `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-non-null-assertion`, `@typescript-eslint/ban-ts-comment` |
| No `console.log` in `src/` | `no-console` |
| No blanket `eslint-disable` | `@eslint-community/eslint-comments/no-unlimited-disable` |
| No `fetch` in `useEffect`: use a Server Component or a hook in `src/hooks/` | `no-restricted-syntax` |
| No raw `<button>`, `<input>`, `<select>` or `<textarea>` outside `src/components/ui/`: use the shadcn components there | `grindstone/ui-primitives` |
| No hand-written lists or maps of languages in components, app or hooks: loop over `languageIds`, read `languageInfo`, pick with `<LanguageSelect>` | `no-restricted-syntax` |

## Judgment calls lint can't check

- Add types to an existing `*.types.ts` file first; start a new one only when a new area has
  enough types that none of the existing files fits.
- Types derived from a value (Zod schemas, DB tables) still live in `src/types/`: import the
  value with `import type` and derive with `typeof`.
- A small inline annotation in a signature (e.g. `{ drill: Drill }` as props) can stay inline;
  once it needs a name, it moves to `src/types/`.
- Pure helpers (formatting, labels, slugs, parsing) go in `src/lib/helpers.ts`. A helper
  returns data; the component wraps it in markup.
- Code that does IO gets its own module under `src/lib/`.
- UI controls are shadcn components (Base UI, `base-nova` style) in `src/components/ui/`,
  added with `pnpm dlx shadcn@latest add <name>` and styled with the shadcn tokens in
  `src/app/globals.css` (`bg-card`, `text-muted-foreground`, `text-destructive`,
  `text-success`, ...) rather than raw Tailwind palette colors.

## Languages

Drills can be solved in more than one language, and the list will grow. UI code never assumes
there are exactly two.

- Pick a language with `<LanguageSelect>` (`src/components/language-select.tsx`), a dropdown.
  Don't use tabs, toggle groups or a two-way switch: they don't scale past a few options.
- Read labels, short labels and file extensions from `languageInfo` in `src/lib/helpers.ts`,
  and loop over `languageIds`. Don't write `language === "python" ? ... : ...` for display.
- For "what's next", ask for the next unsolved language (`firstUnsolvedLanguage(status, current)`),
  not "the other one". Use `everyLanguagePhrase` in copy instead of "both languages".
- Per-language counts are `Record<DrillLanguageId, number>` (`byLanguage`), not one field per language.

Adding a language:

1. Add its id to `DrillLanguageId` (`src/types/runner.types.ts`) and an entry to `languageInfo`.
   TypeScript then flags every `Record<DrillLanguageId, ...>` that's missing it.
2. Add it to `languageIdSchema` (`src/lib/progress.ts`) and the drill schema (`src/lib/drills.ts`),
   and give every drill in `drills/` a starter, solution and check for it.
3. Add a runner in `src/lib/drill-runner.ts` and the worker, and `formatValue` support in helpers.
4. Language-specific behaviour (Python's warm-up and syntax check) stays keyed to that language;
   everything else picks it up from the registry.
