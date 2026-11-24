# Architecture review checklist

Go through the diff (or the tree). For each issue report: `file:line` — rule broken — concrete fix. Order by impact: coupling problems first, naming/cosmetics last (or skip them).

## Boundaries
- [ ] Any import from a sibling slice (`features/a` → `features/b`, `entities/x` → `entities/y`)?
- [ ] Any import going *up* a layer (entity → feature, feature → page, shared → anything else)?
- [ ] Any deep import past another slice's `index.ts`?
- [ ] Any intra-slice import written as an absolute alias instead of relative?

## Placement
- [ ] Does anything in `shared/` mention a business concept (user, order, product, plan, tenant…)? → move to an entity/feature.
- [ ] Is anything in `entities/` a flow (multi-step, orchestration, route wiring) or does it combine two entities? → feature or widget.
- [ ] Was something moved to `entities/` or `shared/` with only one consumer? → move it back.
- [ ] Is a page doing data transformation or business rules? → push into a feature.
- [ ] Is a new feature split into subfeatures before it needs to be? → flatten.

## Naming
- [ ] Any file or folder name not in kebab-case (`UserAvatar.tsx`, `useCart.ts`, `formatPrice.ts`)? → `user-avatar.tsx`, `use-cart.ts`, `format-price.ts`. Exports keep their normal casing.

## Public API
- [ ] Is `index.ts` exporting internals nobody uses outside? Trim it.
- [ ] Any layer-wide barrel (`features/index.ts`)? Remove.
- [ ] `export *` in a slice barrel? Replace with explicit exports.

## Redux / RTK Query
- [ ] Any `createApi` outside `shared/api/base-api.ts`? → `baseApi.injectEndpoints` in the owning slice.
- [ ] Server data copied into a `createSlice`? → read it from the RTK Query cache.
- [ ] Feature slice handling another feature's actions in `extraReducers`? → listener in `app/store/listeners.ts` or tag invalidation.
- [ ] Reducer/middleware registered outside `app/store`?
- [ ] Untyped `useSelector` / `useDispatch`? → `useAppSelector` / `useAppDispatch` from `@/shared/store`.

## Cross-feature
- [ ] Is feature A coordinating with feature B? Is it using a pattern from `cross-feature.md` (composition, RTK Query tag invalidation, callbacks, entity, listener middleware) rather than an import or a shared global store slice?

## Health
- [ ] Lint boundary rules present and at `error` for migrated layers?
- [ ] Circular dependency check in CI?

## Tone
Don't block a PR over folder naming when boundaries are sound. Explain *why* a violation matters (what becomes harder to change or delete), not just which rule it breaks.
