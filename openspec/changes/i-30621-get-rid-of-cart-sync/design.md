# Design

## Context

The app owns confirmed lines, waiting quantities and cart errors. A row can disappear during a request or receive new selections without remounting.

## Goals / Non-Goals

Keep the existing layout, notifications and focus behavior. Let the store finish requests after navigation.

## Decisions

- `IS_CART_UPDATING` disables selectors during a write or pull. `cart/getIsAdding` also covers the one-second quantity delay, so forms and other line actions stay disabled while quantities remain adjustable.
- Only selectors read `cart/getDisplayQuantity`. `DetailedCart.vue` dispatches `cart/flushPendingQuantities` on route leave except for checkout, which performs its own flush.
- The page captures the adjacent focus target before deletion and awaits `cart/removeItem` to announce success. It survives the row's removal.
- `useCartItemRemovableOptions` edits a copy. Comparing saved selections with that copy preserves Restore across the row's own changes. Different selections or a failed edit refill the row from the current line.

## Risks / Trade-offs

Refilling after a failed option edit clears earlier Restore buttons. This keeps the displayed and editable options consistent with the line, including after a lost response.
