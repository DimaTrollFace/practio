# Incremental migration from components/hooks/utils

Goal: every step leaves the app working and shippable. No big-bang rewrite, no long-lived migration branch.

## Step 0 — Map before moving

Survey the tree (`src/components`, `hooks`, `utils`, `store`, `services`, `pages`). For each file, tag the domain it belongs to (or "generic"). Show the new kebab-case file name in the target column. Present the mapping to the user as a table before moving anything — it's cheap to correct now and expensive later. Identify the domains (usually 3–10) and pick the **smallest, least-imported** one as the pilot.

## Step 1 — Path aliases

Add `@/shared/*`, `@/entities/*`, `@/features/*`, `@/widgets/*`, `@/pages/*`, `@/app/*` to tsconfig, bundler and test runner. Nothing moves yet. Verify the build passes.

## Step 2 — `shared/`

Move clearly generic code: UI primitives (Button, Modal, Input), API client, date/format utils, generic hooks (`useDebounce`, `useMediaQuery`), config. Use `git mv` to preserve history, and rename to kebab-case as you move (`Button.tsx` → `shared/components/button.tsx`, `useDebounce.ts` → `shared/hooks/use-debounce.ts`). Moving and renaming in the same step avoids touching every import twice. Update imports with a codemod or IDE refactor, not by hand.

For Redux: create `shared/api/base-api.ts` (one `createApi` with empty `endpoints` and all `tagTypes`) and `shared/store/hooks.ts`, and move store setup to `app/store/`. If the app has one big `createApi` with every endpoint, keep it working and move endpoints out with `injectEndpoints` one feature at a time, as each feature migrates. If it has several `createApi` instances, merge them into the base API so tag invalidation works across features.

## Step 3 — One pilot feature, end to end

Move everything for the pilot domain into `features/<name>/` with an `index.ts`. Update consumers to import from `@/features/<name>`. This proves the pattern and surfaces the real pain points (usually: shared types and cross-feature imports).

## Step 4 — Public APIs and stop deep imports

Add `index.ts` to every new slice. Turn on `boundaries/entry-point` as `warn`.

## Step 5 — `entities/` when reuse appears

As more features move, things used by 2+ features (User type + avatar, Product card, RTK Query endpoints for shared data) go to `entities/<noun>/`.

## Step 6 — Remaining features, one PR each

One domain per PR keeps reviews small and rollbacks easy.

## Step 7 — Lint to `error`

Once a layer is clean, flip its rules to `error` so it can't regress. Keep a short allowlist (with TODOs and owners) for known violations rather than disabling rules globally.

## Tips

- Do moves and logic changes in **separate** commits/PRs. Pure moves are easy to review; mixed ones aren't.
- Run `madge --circular` before and after each step; cycles often surface during moves.
- The old `components/` folder shrinking to zero is the progress metric.
