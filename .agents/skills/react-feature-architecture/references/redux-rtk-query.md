# Redux Toolkit + RTK Query in this architecture

The default state stack is Redux Toolkit (RTK 2.x) for client state and RTK Query for server state. Check `package.json` for the installed versions; the `.withTypes()` helpers and `combineSlices` need RTK 2 / react-redux 9.

## Where things live

```
src/
├── app/
│   └── store/
│       ├── index.ts          # configureStore, RootState, AppDispatch
│       └── listeners.ts      # listener middleware: cross-feature reactions
├── shared/
│   ├── api/
│   │   └── base-api.ts       # the ONE createApi instance, empty endpoints, tagTypes
│   └── store/
│       └── hooks.ts          # useAppDispatch / useAppSelector
├── entities/cart/
│   ├── api/cart-api.ts       # baseApi.injectEndpoints(...) for data 2+ features read
│   ├── types/cart.types.ts
│   └── index.ts
└── features/checkout/
    ├── api/checkout-api.ts   # baseApi.injectEndpoints(...) for this feature's endpoints
    ├── store/checkout-slice.ts  # createSlice for client-only state, if needed
    ├── hooks/                # hooks composing selectors/endpoints for components
    ├── components/
    └── index.ts
```

Rules:
- **One `createApi`** in `shared/api/base-api.ts`. Every slice adds endpoints with `baseApi.injectEndpoints`. Several `createApi` instances means several caches that can't invalidate each other, which breaks the cross-feature pattern below.
- **Endpoints live with the slice that owns the data.** If two features need the same endpoint, move it to an entity (promotion rule).
- **Feature client state** goes in the feature's `store/` as a `createSlice`. Keep server data out of slices; RTK Query already caches it.
- **Only `app/store` assembles the store.** It is the one place allowed to import every feature's reducer.

## Base API

```ts
// shared/api/base-api.ts
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: "/api" }),
  tagTypes: ["Cart", "Order", "Product", "User"],
  endpoints: () => ({}),
});
```

`tagTypes` is a list of cache-tag names, not business logic, so it's fine in `shared/`. It is the shared vocabulary features use to invalidate each other's data without importing each other.

## Injecting endpoints in a slice

```ts
// entities/cart/api/cart-api.ts
import { baseApi } from "@/shared/api";
import type { CartItem } from "../types/cart.types";

export const cartApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCart: build.query<CartItem[], void>({
      query: () => "/cart",
      providesTags: ["Cart"],
    }),
  }),
});

export const { useGetCartQuery } = cartApi;

// entities/cart/index.ts
export { useGetCartQuery } from "./api/cart-api";
export type { CartItem } from "./types/cart.types";
```

## Feature slice (client state)

```ts
// features/cart/store/cart-ui-slice.ts
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const cartUiSlice = createSlice({
  name: "cartUi",
  initialState: { isDrawerOpen: false },
  reducers: {
    drawerToggled: (s) => { s.isDrawerOpen = !s.isDrawerOpen; },
    drawerClosed: (s) => { s.isDrawerOpen = false; },
  },
  selectors: {
    selectIsDrawerOpen: (s) => s.isDrawerOpen,
  },
});

export const { drawerToggled, drawerClosed } = cartUiSlice.actions;
export const { selectIsDrawerOpen } = cartUiSlice.selectors;

// features/cart/index.ts — export the slice so app/store can register it
export { cartUiSlice, drawerClosed } from "./store/cart-ui-slice";
export { CartDrawer } from "./components/cart-drawer";
```

`createSlice`'s `selectors` field types selectors against the slice's own state, so features never need `RootState` for their own selectors.

## Store assembly

```ts
// app/store/index.ts
import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { baseApi } from "@/shared/api";
import { cartUiSlice } from "@/features/cart";
import { checkoutSlice } from "@/features/checkout";
import { listener } from "./listeners";

const rootReducer = combineSlices(baseApi, cartUiSlice, checkoutSlice);

export const store = configureStore({
  reducer: rootReducer,
  middleware: (gDM) => gDM().prepend(listener.middleware).concat(baseApi.middleware),
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
```

## Typed hooks

```ts
// shared/store/hooks.ts
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/app/store"; // type-only import

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

This is the one allowed "upward" import: `import type` from `app/store`. Types are erased at build time, so there is no runtime cycle. The lint config in `eslint-boundaries.md` allows exactly this (type-only, `shared/store` → `app/store`) and nothing else.

## Anti-patterns to flag

- A `createApi` call anywhere except `shared/api/base-api.ts`.
- Server data copied into a `createSlice` (`setCart(data)` after a fetch). Use the RTK Query cache.
- A feature importing another feature's slice, actions, selectors or endpoint hooks. Use the patterns in `cross-feature.md`.
- A feature registering its own reducer or middleware. Only `app/store` does that.
- `useSelector((state: any) => ...)` or untyped `useDispatch`. Use the typed hooks from `@/shared/store`.
