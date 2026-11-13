---
name: frontend-architecture
description: Use when structuring a frontend codebase. Covers module and folder organization, state boundaries, data-fetching layers, build configuration, and keeping a large application navigable. Trigger on "how should i structure this frontend", "our components folder is a mess", "where should data fetching live", "set up a frontend monorepo". Do not use for component-level state and hooks — see the react skill.
metadata:
  category: frontend
  version: 1.0.0
  tags: [architecture, structure, state, bundling, monorepo]
---

# Frontend Architecture

## Purpose

Structure a frontend so that a new engineer can find the code for a feature in under a minute, and so that changing one feature does not require touching five others.

## When to Use

- Starting a new frontend application.
- A codebase where features are scattered across `components/`, `utils/`, `hooks/`, and `types/`.
- Deciding where state belongs and what owns data fetching.
- Setting up a monorepo or splitting a large application.

## Capabilities

- Feature-based organization and module boundaries.
- State layering: server cache, global client state, feature state, component state.
- Data-access layer design and API client structure.
- Build configuration, code splitting, and bundle budgets.
- Monorepo structure and shared package design.

## Inputs

- The application's feature set and team structure.
- Current pain: where changes ripple, what is hard to find.
- Build tooling and deployment target.

## Outputs

- A folder structure organized by feature, not by file type.
- Explicit rules for what may import what.
- Bundle budgets enforced in CI.

## Workflow

1. **Organize by feature, not by kind** — `features/checkout/` containing its components, hooks, api, and types beats `components/`, `hooks/`, `api/` each containing a slice of every feature.
2. **Draw the import rules** — Dependencies flow one way: `app → features → shared`.
   - `app/` may import features, but only through each feature's `index.ts`, never from inside it.
   - Features may import from `shared/`. Features may not import from each other; if two need the same thing, it moves to `shared/`.
   - `shared/` imports nothing from `features/` or `app/`.
   Enforce this with a lint rule, not a convention document.
3. **Layer the state deliberately** — Server data in a query cache. Genuinely global client state (theme, session) in one store. Everything else stays local. Most "global state" is server state in disguise.
4. **Centralize the API client** — One place that knows about base URLs, auth headers, error mapping, and retries. Feature code calls typed functions, not `fetch`.
5. **Budget the bundle** — Set a size limit per route and fail the build when it is exceeded. Bundle size regresses one dependency at a time.

## Component Structure

Colocate everything a component owns. The same rules apply in `features/`, `app/`, and `shared/`.

1. **Single file first, folder when it grows** — A simple component is one file (`user-avatar.tsx`). It becomes a folder once it has its own child components, hooks, styles, or tests. The folder's `index.tsx` is the component itself, not a re-export.
2. **Flat inside the folder** — Keep private files next to `index.tsx`. Add `components/` and `hooks/` subfolders only when the folder gets crowded (roughly more than 5–6 files).
3. **The folder is private** — Code outside imports only the folder (`order-table`), never its internals (`order-table/row`). Children never import their parent's `index.tsx`; that creates a cycle.
4. **Promote on the second consumer** — When another component in the same feature needs a private child or hook, move it up to the feature's `components/` or `hooks/`. When another feature needs it, move it to `shared/`. Never import sideways out of another component's folder.
5. **At most two levels deep** — A complex component may have children; a child should not have its own children folder. Needing that depth means the child is really a feature-level component.
6. **Tests and styles sit next to what they cover** — `order-table/order-table.spec.tsx`, not a spec outside the folder.

```text
features/orders/components/
  order-status-badge.tsx         # simple: one file
  order-table/                   # complex: a folder
    index.tsx                    # the component
    order-table.module.scss
    order-table.spec.tsx
    row.tsx                      # private child component
    use-order-sorting.ts         # private hook
```

## Routing and Redirects

Split the route map from the router.

- **The route map lives in `shared/`** — A typed map of URLs (`routes.login`, `routes.orders.detail`) knows nothing about feature code, so any layer may import it. This is what lets a feature navigate without importing `app/`.
- **The router lives in `app/`** — The route tree, layouts, lazy page loading, and guards. It is the only place that knows which feature renders at which URL.

Put each redirect where its reason lives:

| Redirect | Where | Example |
|---|---|---|
| Access policy for a group of routes | Guard/middleware in `app/` | Not signed in → login |
| Outcome of the user's action on a page | The feature's page, via the router's navigate + the shared route map | After login → home; after password reset → login |
| Reusable component inside a feature | Nowhere — it exposes `onSuccess` / `onCancel` callbacks and the page decides | A form used in both a dialog and a page |

## Best Practices

- Configure one `src/` alias (e.g. `@/`) in a single source of truth — tsconfig `paths`, read by the bundler — and use it for imports across top-level modules (`@/shared/router`). Keep relative paths inside a module (`./row`, `../api`) so the module stays movable. Lint against relative paths that climb into another top-level folder.
- A `utils/` folder is where code goes to be forgotten. If a function belongs to a feature, keep it in the feature.
- Each feature has exactly one `index.ts` that exports only its public surface — the components, hooks, and types other code is allowed to use. Everything else stays private to the feature.
- Avoid barrel files anywhere else (e.g. an `index.ts` re-exporting all of `shared/`). They defeat tree-shaking and create import cycles; import shared code from its source module.
- Route-level code splitting is nearly free and pays for itself immediately. Component-level splitting rarely does.
- Do not put server data in a global store. It has staleness, refetch, and error semantics that a store does not model — you will rebuild a query library, badly.
- A shared component library inside the app is fine. Extracting it into a package before a second consumer exists is premature.
- Keep the dependency count low. Every dependency is bundle weight, a supply-chain risk, and a future migration.

## Examples

**Feature-based structure with enforced boundaries:**

```text
src/
  app/                    # routing, providers, global layout
  features/
    checkout/
      components/         # only used by checkout
      hooks/              # checkout hooks
      api/                # checkout endpoints, typed
      types.ts            # checkout domain types
      index.ts            # the feature's public surface
    orders/
    account/
  shared/
    components/           # design-system primitives, no business logic
    hooks/                # generic hooks, no feature knowledge
    api/                  # http client, auth, error mapping
    router/index.ts       # typed URL map; the router itself stays in app/
    lib/                  # genuinely cross-cutting helpers
```

```javascript
// eslint.config.js — the boundaries are enforced, not merely documented.
const features = ["checkout", "orders", "account"];

{
  rules: {
    "import/no-restricted-paths": ["error", {
      zones: [
        // Features must not import each other.
        ...features.map((name) => ({
          target: `./src/features/${name}`,
          from: "./src/features",
          except: [`./${name}`],
          message: "Features must not import each other. Move shared code to src/shared.",
        })),
        // shared/ must not depend on features or app.
        {
          target: "./src/shared",
          from: ["./src/features", "./src/app"],
          message: "shared/ must not import from features/ or app/.",
        },
      ],
    }],
    // app/ reaches a feature only through its index.ts.
    "no-restricted-imports": ["error", {
      patterns: [{
        group: ["**/features/*/*"],
        message: "Import a feature through its index.ts, not its internals.",
      }],
    }],
  },
}
```

Scope the `no-restricted-imports` rule to files outside `src/features/` (or use relative imports inside a feature) so a feature's own files can still import each other.

**A bundle budget that fails the build:**

```json
{
  "bundlesize": [
    { "path": "dist/assets/index-*.js", "maxSize": "180 kB", "compression": "brotli" },
    { "path": "dist/assets/checkout-*.js", "maxSize": "90 kB", "compression": "brotli" }
  ]
}
```

## Notes

- The single most effective architectural rule in a frontend codebase is "features may not import each other". It is trivially enforceable and prevents the coupling that makes large frontends unchangeable.
- Analyze the bundle before optimizing it. `vite-bundle-visualizer` or `source-map-explorer` will usually show one date library or one icon set accounting for a third of the payload.
- Monorepos solve a versioning problem between packages. If you have one application, a monorepo is overhead with no corresponding benefit.
