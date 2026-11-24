---
name: react-feature-architecture
description: Structure, scaffold, migrate, review and enforce feature-based architecture in React/TypeScript frontends (app/ → pages/ → features/ → entities/ → shared/, public index.ts APIs, no sibling-feature imports, eslint-plugin-boundaries, Redux Toolkit + RTK Query). Use this skill whenever the user asks where code should live in a React project, wants to add a new feature/module/page, reorganize or refactor folder structure, move away from a components/hooks/utils layout, fix circular or cross-feature imports, set up path aliases or import-boundary lint rules, decide where Redux slices, RTK Query endpoints or the store setup should go, or review a React PR for architecture — even if they don't say "feature-based" or "FSD".
---

# Feature-based React architecture

A pragmatic, lighter-weight take on Feature-Sliced Design: organize the top level by **domain ownership** (not by technical role), keep the familiar components/hooks/utils folders *inside* each domain slice, and make boundaries real with public APIs and lint rules.

The point is not the folder names. The point is that each business area can be understood, changed, and deleted without hunting through the whole tree, and that coupling between areas is explicit and visible in imports.

## When not to apply it

Push back (briefly) if the project is a small solo app, an MVP still finding its shape, a marketing site, or has little domain depth. Suggest a flat structure and say when to revisit (e.g. "once you have 3+ domains or 2+ developers touching different areas"). Architecture should reduce friction, not add it early.

## Layers

```
src/
├── app/        # bootstrap: providers, router, global styles, app init. No domain logic.
├── pages/      # route-level composition. Thin: params, layout, compose features.
├── widgets/    # OPTIONAL: large page blocks that compose several features (add only when pages get fat)
├── features/   # business domains: auth, catalog, cart, orders, billing ...
│   └── <feature>/
│       ├── components/   # React components
│       ├── hooks/        # custom hooks (composing selectors, endpoint hooks, UI logic)
│       ├── api/          # RTK Query endpoints: baseApi.injectEndpoints(...)
│       ├── store/        # Redux Toolkit createSlice for client state — only if needed
│       ├── utils/        # pure helpers
│       ├── types/        # TS types and interfaces
│       ├── constants/    # constants and config values — only if needed
│       └── index.ts      # the ONLY entry point for outsiders
├── entities/   # domain building blocks reused by 2+ features: user, product, order
│   └── <entity>/  (same inside layout, usually just components/, hooks/, api/, types/, index.ts)
└── shared/     # zero business knowledge, same folder names:
    └── components/ (ui kit), hooks/, api/ (the single RTK Query baseApi), store/ (typed hooks), utils/, types/, constants/, config/
```

Every slice — feature, entity, widget, subfeature — uses the same familiar type-based folders inside. The domain split happens at the slice level; inside a slice, grouping by file type is fine and easy to navigate because the slice is small. Create only the folders a slice actually needs.

**Dependency direction — a layer may only import from layers below it:**

```
app → pages → widgets → features → entities → shared
```

Hard rules (these are what make the structure worth having):

1. **No sibling imports.** `features/cart` must not import `features/orders`. Same for entities importing each other and widgets importing each other. Coordination happens one level up (page/widget) or through the patterns in `references/cross-feature.md`.
2. **No deep imports across slices.** Outsiders import `@/features/cart`, never `@/features/cart/components/cart-item`. Inside a slice, use relative imports freely.
3. **`shared/` knows nothing about the business.** If a util mentions orders, users, prices-with-our-tax-rules, it is not shared.
4. **`entities/` don't contain flows.** No page orchestration, multi-step processes, or route wiring — those are features.

### What belongs in `entities/`

One folder per domain *noun* (user, product, order, cart), holding that noun's types, small UI (e.g. `user-avatar.tsx`), and RTK Query endpoints (`api/`). The admission rule: "is this a reusable piece of a single domain concept?" If code needs two entities at once, it is a feature or widget, not an entity. Keeping entities to one noun each is what stops the layer from turning into a junk drawer.

### Promotion rule

Code starts inside the feature that needs it. Move it down to `entities/` only when a **second** feature actually needs it, and only if it can move without dragging feature-specific orchestration with it. Move it to `shared/` only once it has no domain knowledge left. One hypothetical future reuse is not a reason.

### Subfeatures

Most features start flat. Split into subfeatures (`features/orders/checkout`, `features/orders/history`, `features/orders/shared`) only when one feature grows several independent flows. Subfeatures may use their parent's `shared/` but not each other's internals.

## Public API (`index.ts`)

- One `index.ts` per slice (feature, entity, widget, subfeature). Export the minimum: the components, hooks and types consumers actually use.
- **Never** create a barrel that re-exports a whole layer (`features/index.ts`, `entities/index.ts`). These hurt tree-shaking, slow down Vite/Jest/Vitest, and create circular imports.
- Prefer named exports. Avoid `export *` in slice barrels — explicit exports keep the surface intentional and reviewable.
- `shared/components` is an exception where per-component entry points (`@/shared/components/button`) are fine and often better for bundle size.

## File and folder naming: kebab-case everywhere

Every file and folder name is kebab-case, with no exceptions for components or hooks. Only the **file name** changes; the exported identifiers keep normal React/TS casing (hooks must still start with `use` for the Rules of Hooks lint).

| What | File | Export |
|---|---|---|
| Component | `components/cart-item.tsx` | `export function CartItem` |
| Hook | `hooks/use-cart.ts` | `export function useCart` |
| Util | `utils/format-price.ts` | `export function formatPrice` |
| Types | `types/cart-item.types.ts` (or a single `types/index.ts` for small slices) | `export interface CartItem` |
| Slice / folder | `features/product-details/`, `entities/order-status/` | — |
| Page | `pages/product/product-page.tsx` | `export function ProductPage` |

Why: kebab-case avoids case-sensitivity bugs (macOS and Windows are case-insensitive, Linux CI is not, so `UserAvatar.tsx` vs `userAvatar.tsx` can pass locally and break in CI), and one rule for every file is easier to follow and lint than "PascalCase for components, camelCase for hooks".

Avoid the `Button/Button.tsx` + `Button/index.ts` folder-per-component pattern inside slices; a single `button.tsx` file is enough. Use a folder (`components/cart-item/`) only when a component really has several files, and still name them in kebab-case.

Apply this to every file you create or move. When reviewing or migrating, flag camelCase/PascalCase file names and include the rename in the plan. Enforce it with the lint rule in `references/eslint-boundaries.md`.

## Inside a slice

Don't prescribe a rigid container/component split. Practical guidance:

- Components *may* call the feature's own hooks (e.g. `useGetCartQuery()` or a `useCartCount()` hook in `hooks/`). That's normal modern React.
- Keep presentational pieces that are reused across contexts prop-driven.
- What to avoid in leaf UI: reaching into another slice, router internals, or raw `fetch` calls. Put requests in `api/` and wrap them in hooks in `hooks/`.
- State stack is Redux Toolkit + RTK Query. Server state: one `createApi` in `shared/api/base-api.ts`; each slice adds its endpoints in `api/` with `baseApi.injectEndpoints` and exports the generated hooks (`useGetCartQuery`, `usePlaceOrderMutation`) from `index.ts` only if outsiders need them. Cross-feature refreshes use `providesTags` / `invalidatesTags`, not imports.
- Client state: `createSlice` in the slice's `store/`, with selectors in the slice's `selectors` field. Never copy server data into a slice.
- `app/store` is the only place that assembles reducers, middleware and listeners. Components use `useAppDispatch` / `useAppSelector` from `@/shared/store`.
- Read `references/redux-rtk-query.md` whenever you create or move endpoints, slices or store setup.

## Workflows

### Scaffolding a new project or feature

1. Infer the router from package.json. Assume Redux Toolkit + RTK Query; if they aren't installed, ask before adding them.
2. Create the folders, `tsconfig` path aliases, and a minimal `index.ts` per slice.
3. Add the boundaries lint config from `references/eslint-boundaries.md` on day one — it's much cheaper than retrofitting.
4. For a new feature, generate `index.ts` plus only the folders needed from `components/`, `hooks/`, `api/`, `store/`, `utils/`, `types/`, `constants/`. All file names kebab-case (`components/wishlist-button.tsx`, `hooks/use-wishlist.ts`, `api/wishlist-api.ts`, `store/wishlist-slice.ts`). Register any new slice reducer in `app/store`.

### Migrating an existing components/hooks/utils codebase

Never propose a big-bang rewrite. Follow `references/migration.md`: aliases → `shared/` → one isolated feature end-to-end → public APIs → `entities/` when reuse appears → lint (start as `warn`, flip to `error`).

### Deciding where a piece of code goes

Walk this, top to bottom, stop at first yes:
1. Is it bootstrap/providers/router config? → `app/`
2. Is it a route component? → `pages/`
3. Does it compose 2+ features into one block reused on several pages? → `widgets/`
4. Does it implement a user-facing flow or business action? → `features/<name>`
5. Is it a reusable piece of one domain noun, needed by 2+ features? → `entities/<noun>`
6. Does it have zero business knowledge? → `shared/`
7. Otherwise → keep it in the feature that uses it.

State the answer and the one-line reason.

### Reviewing code / a PR for architecture

Use `references/review-checklist.md`. Report violations with file:line, the rule broken, and a concrete fix (where the code should move or which pattern to use). Distinguish real coupling problems from cosmetic naming issues; don't nitpick folder names if boundaries are sound.

### Cross-feature communication

When feature A needs to react to or use something from feature B, read `references/cross-feature.md` and pick the lightest pattern that works. This is the place where teams most often quietly break the rules, so give a concrete pattern rather than "just import it".

## Reference files

- `references/eslint-boundaries.md` — ready-to-use ESLint flat config + tsconfig aliases. Read when setting up or fixing enforcement.
- `references/redux-rtk-query.md` — base API, injected endpoints, slices, store assembly, typed hooks. Read when touching state or data fetching.
- `references/cross-feature.md` — patterns for features that need to talk to each other (composition, tag invalidation, listener middleware). Read when one feature needs another.
- `references/migration.md` — step-by-step incremental migration. Read when restructuring an existing codebase.
- `references/review-checklist.md` — checklist for architecture reviews.
