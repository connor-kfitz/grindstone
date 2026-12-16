# Home

The landing page a user sees first at the site root. Today it only shows the app name;
it will become the entry point into the drill list.

## Sub-features

- `home-open`: opening the site shows the "Grindstone" heading

## How to get to it (user POV)

- Open the site root: `/`

## Driving it with Playwright

Preconditions: baseline only.

- **Open the home page.** Run `pnpm verify --grep home-open`. The test visits `/` and
  expects a level-1 heading named "Grindstone".
- **Proof.** `artifacts/verify/home/home-open.png` shows the heading;
  `artifacts/verify/home/home-open.aria.yml` contains `heading "Grindstone" [level=1]`.

## Gotchas

- The first run compiles the page in dev mode and can take several seconds; Playwright's
  default timeouts cover it.
