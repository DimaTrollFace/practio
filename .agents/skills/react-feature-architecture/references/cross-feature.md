# Cross-feature communication

Features must not import each other. When feature A needs something from feature B, pick the **lightest** pattern below that solves it, in this order. Examples use Redux Toolkit + RTK Query (see `redux-rtk-query.md` for the store setup).

## 1. Compose at the page or widget (default)

The page imports both features and wires them with props. Neither feature knows about the other.

```tsx
// pages/product/product-page.tsx
import { ProductDetails } from "@/features/product-details";
import { AddToCart } from "@/features/cart";

export function ProductPage() {
  const { id } = useParams();
  return (
    <ProductDetails
      productId={id!}
      actions={<AddToCart productId={id!} />}   // slot: details renders whatever it is given
    />
  );
}
```

Use slots (`actions`, `footer`, `renderItem`) when feature A must *render* something from feature B at a specific spot.

## 2. RTK Query tag invalidation (most common in practice)

"After placing an order, the cart should refresh" is a cache problem, not a messaging problem. The cart query provides the `"Cart"` tag; the checkout mutation invalidates it. Checkout doesn't import anything from cart — the tag name in `baseApi.tagTypes` is the only shared contract.

```ts
// entities/cart/api/cart-api.ts
getCart: build.query<CartItem[], void>({ query: () => "/cart", providesTags: ["Cart"] }),

// features/checkout/api/checkout-api.ts
import { baseApi } from "@/shared/api";

export const checkoutApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    placeOrder: build.mutation<{ orderId: string }, void>({
      query: () => ({ url: "/orders", method: "POST" }),
      invalidatesTags: ["Cart", "Order"],   // every component using the cart refetches
    }),
  }),
});

export const { usePlaceOrderMutation } = checkoutApi;
```

If checkout also needs to *read* the cart (e.g. to show the item count), the `getCart` endpoint belongs in `entities/cart`, and both features import `useGetCartQuery` from `@/entities/cart`.

This only works with a single `createApi` (`shared/api/base-api.ts`) — tags don't cross separate API instances.

## 3. Callbacks through the page

Feature A exposes an `onX` prop; the page passes a handler that drives feature B.

```tsx
<CheckoutForm onSuccess={(orderId) => navigate(`/orders/${orderId}`)} />
```

## 4. Move the shared piece down to `entities/`

If A and B both need the same type, small UI, endpoint, or client-state slice about one domain noun, extract it into `entities/<noun>` and have both import from there.

## 5. Listener middleware in `app/` (client-state reactions)

When an event in feature A must change feature B's **client** state (not server data — that's pattern 2), register a listener in `app/store/listeners.ts`. `app/` may import from every feature, so neither feature knows about the other.

```ts
// app/store/listeners.ts
import { createListenerMiddleware } from "@reduxjs/toolkit";
import { checkoutApi } from "@/features/checkout";
import { drawerClosed } from "@/features/cart";

export const listener = createListenerMiddleware();

listener.startListening({
  matcher: checkoutApi.endpoints.placeOrder.matchFulfilled,
  effect: (_action, api) => {
    api.dispatch(drawerClosed());
  },
});
```

Each feature exports only what the listener needs (`checkoutApi` / an action creator) through its `index.ts`. Keep listeners few and named after the business rule they implement; they are invisible control flow, so don't reach for them when tags or composition will do.

Do **not** handle another feature's action inside a feature slice's `extraReducers` — that is a cross-feature import with extra steps.

## Anti-patterns to flag

- `import { ... } from "@/features/other"` inside a feature — even through `index.ts`. Fix with one of the above.
- A feature slice reacting to another feature's actions via `extraReducers`.
- Manually calling `dispatch(cartApi.util.invalidateTags(...))` from another feature, or calling another feature's endpoint hooks. Declare `invalidatesTags` on your own mutation instead.
- A shared/global slice that every feature writes into to "communicate" — hidden coupling with extra steps.
- Putting a shared hook in `shared/` because it's "used in two places" while it still knows about orders/users — that's an entity.
