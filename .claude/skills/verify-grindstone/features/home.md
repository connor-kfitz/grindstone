# Home

The landing page at the site root. It shows the app name and a "Drills" card with one row
per drill file, sorted by id. Each row shows the drill's title, then its difficulty and tags
as badges, and links to that drill's page. Every drill page has an "All drills" link back here.

## Sub-features

- `home-open`: opening the site shows the "Grindstone" heading
- `home-drill-list`: the Drills list has one link per drill file, each showing its title, difficulty and tags
- `home-open-drill`: clicking a drill in the list opens its drill page
- `home-back-from-drill`: the "All drills" link on a drill page returns to the home page

## How to get to it (user POV)

- Open the site root: `/`
- From any drill page (`/drills/[id]`), click "All drills" at the top

## Driving it with Playwright

Preconditions: baseline only. The list journey reads the expected drills with `loadDrills()`
from `src/lib/drills.ts`, so it keeps passing as drills are added.

- **Open the home page.** Run `pnpm verify --grep home-open`. The test visits `/` and
  expects a level-1 heading named "Grindstone".
- **Drill list.** `pnpm verify --grep home-drill-list` visits `/`, expects the list named
  "Drills" to hold exactly one link per drill file, and for each drill a link whose name
  contains its title, whose `href` is `/drills/<id>`, and whose badges read the difficulty
  followed by each tag, in drill-file order.
- **Open a drill.** `pnpm verify --grep home-open-drill` clicks the "Sum a range with a step"
  link and expects the URL `/drills/for-loop-range` and a level-1 heading with that title.
- **Back from a drill.** `pnpm verify --grep home-back-from-drill` visits
  `/drills/for-loop-range`, clicks the "All drills" link, and expects the URL `/` and the
  "Grindstone" heading.
- **Proof.** Each sub-feature saves `artifacts/verify/home/<sub-feature-id>.png` and
  `.aria.yml`, captured after the navigation or check. `home-drill-list.aria.yml` contains
  `list "Drills"` with a `link` per drill.

## Gotchas

- The first run compiles the page in dev mode and can take several seconds; Playwright's
  default timeouts cover it.
- The difficulty and tags are shadcn Badges. Locate them inside the row's link with
  `[data-slot=badge]`; the difficulty badge comes first.
