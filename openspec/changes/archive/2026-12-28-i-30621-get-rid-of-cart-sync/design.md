# Design

## Context

The app owns confirmed lines, waiting quantities and cart errors. A row can disappear during a request or receive new selections without remounting.

## Goals / Non-Goals

Keep the existing layout, notifications and focus behavior. Let the store finish requests after navigation.

## Decisions

- `IS_CART_UPDATING` disables selectors through the last write or pull. `cart/isCartLocked` also covers the quantity delay. The alteration form checks this lock before and after validation and awaits `cart/removeItem` when all upgrades are cleared.
- Only selectors read `cart/getDisplayQuantity`. `DetailedCart.vue` dispatches `cart/flushPendingQuantities` on route leave except for checkout, which performs its own flush.
- The page captures the focus target before deletion and announces success after `cart/removeItem` resolves.
- `useCartItemRemovableOptions` edits a copy. Comparing saved selections with that copy preserves Restore across the row's own changes. Different selections or a failed edit refill the row from the current line.

## Risks / Trade-offs

Refilling after a failed option edit clears earlier Restore buttons so the row matches the current line.
