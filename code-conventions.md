# Code Conventions

Applies to all TypeScript in this repo. Carried over from `qa-pov`. ESLint enforces each of
these (`eslint.config.mjs`, custom rules in `eslint-rules/`); `pnpm exec eslint . --fix` fixes
most of them. See `PLAN.md` → Trust workflow.

## Where code goes

### Types live in `src/types/`

Every named `type` and `interface` goes in a `*.types.ts` file under `src/types/`,
never in the component, module or script that uses it. Import them with `import type`.

Add to an existing file first. Only start a new `*.types.ts` file when a new area
has enough types that none of the existing files fits.

Types derived from a value (Zod schemas, DB tables) still live here; import the value
with `import type` and derive with `typeof`:

```ts
import type { z } from "zod";
import type { drillSchema } from "@/lib/drills";

export type Drill = z.infer<typeof drillSchema>;
```

A small inline annotation in a function signature (e.g. `{ drill: Drill }` as a
component's props) can stay inline; once it needs a name, it moves to `src/types/`.

### Helpers live in `src/lib/helpers.ts`

Pure helper functions (formatting, labels, slugs, parsing) go in `src/lib/helpers.ts`,
not in the component or page that uses them. Constants those helpers need live there too.

`helpers.ts` is imported by client components, so keep it pure and browser-safe:
no Node built-ins (`fs`, `path`, `child_process`), no database client, no React/JSX.
A helper returns data (e.g. a string); the component wraps it in markup.

Code that does IO stays in its own module under `src/lib/`.

## No semicolons after `}`

Omit the semicolon only when it would immediately follow a closing curly brace:
interfaces, classes, function declarations, `if`/`for`/`while` blocks, and object
literals or arrow functions assigned to a variable.

```ts
interface Drill {
  id: string
}

function greet() {
  console.log("hi");
}

const config = {
  width: 640,
  height: 480
}
```

Everything else keeps its semicolon as normal, i.e. anything not ending directly in `}`:
`const x = 5;`, `import ... from "...";`, `return foo;`, `const list = [1, 2, 3];`.

**Exception:** an interface/class property whose type is an inline object literal keeps
its semicolon, matching the sibling properties around it.

```ts
export interface DrillRange {
  label: string;
  bounds: { start: number; stop: number };
  step: number;
}
```

## Import order

Default imports first, then a blank line, then named/specific (`{ }`) imports.

Within each group, sort by module path: packages first, then `@/` imports, then relative
(`./`) imports, each alphabetical (case-insensitive). Names inside `{ }` are alphabetical too.
Side-effect imports (`import "./globals.css"`) stay where they are, since moving them can
change CSS order. `pnpm exec eslint . --fix` sorts everything else.

```ts
import Editor from "@monaco-editor/react";
import Link from "next/link";
import DrillCard from "@/components/drill-card";

import { useState } from "react";
import type { Drill, DrillTest } from "@/types/drill.types";
```

## No trailing commas

Omit the trailing comma after the last item in arrays, objects, parameter lists, etc.

```ts
const languages = ["python", "typescript"];

const drill = {
  id: "for-loop-range",
  difficulty: "easy"
}
```

## Self-closing JSX tags

No space before `/>` when a self-closing tag ends on the same line. ESLint enforces this
(`@stylistic/jsx-tag-spacing`), and `pnpm exec eslint src --fix` corrects it.

```tsx
<DrillCard drill={drill}/>
```

A tag whose attributes are split across lines keeps `/>` on its own line, lined up with the
opening `<`.

## Comments

No comments. Code documents itself through clear names and structure. This includes
"why" comments: if something needs explaining, rename or restructure until it doesn't.
