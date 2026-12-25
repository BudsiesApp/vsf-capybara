# Design

## Context

`cart-line-item.vue` currently writes quantity directly, drops its delayed sync when busy and cancels it on unmount. `DetailedCart.vue` announces removal on `removing`, before `removeItem` resolves. The companion app change owns the request queue, confirmed lines, waiting quantities and the error contract.

## Goals / Non-Goals

**Goals:** Reuse the current controls, routes, focus handling and notifications. Keep the store responsible for writes after a row disappears.

**Non-goals:** No new layout, first-refresh overlay, wallet changes or parallel theme queue. Preserve the app interfaces needed by the later #37475 loader and quantity lock.

## Decisions

### Bind only the selector to the pending value

Use `cart/getDisplayQuantity(product)` for the selector and dispatch `cart/updateQuantity` with the line and target. Keep `product.qty` for prices, configuration and counts. Remove the row timer, busy-time early exit for the delayed send, `CART_UPD_ITEM` commit and `cart/sync` call. Retain `IS_CART_SYNCING` for all line controls and their activation guards. The store reports quantity failures via the existing notification action even after the page unmounts.

Await `cart/flushPendingQuantities` before Edit. It sends waiting quantities and waits for the cart queue. Flush on other in-app departures in the page's route-leave hook. Checkout handles its own flush and awaits quantity writes before processing the saved coupon and requesting totals.

Edit initializes the quantity once and saves the displayed value against the current plushie. Keep `cart/editItem` with `waitForTotalsUpdate` for option changes. Cart rows adopt updated options. On failure always call `rollback()`; only a confirmed edit reports the upgrade event.

### Finish removal in the parent

`DetailedCart.vue` captures the adjacent focus target and awaits `cart/removeItem`. The parent survives row destruction. Announce success and focus the next or previous row or empty heading only on confirmation. Discard pending focus on failure.

### Wait for the app's add result

For every product, await `cart/addItem` with the existing submission guards. The app handles the single recovery pull and analytics. On confirmation, navigate or emit `added-to-cart` once as usual. On `ServerError`, keep the inputs and show the message once. A change to a replaced cart uses the same error path: “Your cart is no longer available. Please add your items again.”

`ExtraChargePurchase.vue` still stops with the purchase error on failed removal. Show an add error on the page and open the cart only on success.

### Show the original error text

In the creation wizard, gallery, phrase pillow and vertical steps forms use the `ServerError` message directly. Use the same notification route for removal and option changes. The app maps unconfirmed transport and unreadable response failures to a safe translated `ServerError`, so remove the redundant `TaskResponseError` handling in `get-cart-item-option-error-message.ts`. Keep the safe fallback for unexpected errors. Identical messages let `spawnNotification` suppress duplicates from the non-silent update. The app owns the gift card constructor. Use the project's i18n extraction for new keys.

Forward `clientNotifications` to the unchanged `spawnNotification`. Preserve validation feedback and the ten-second lifetime. Each confirmed add supplies “Product has been added to the cart!”; a visible duplicate stays suppressed. Failed changes, edits and selector changes get no add confirmation.

### Consume the app's readiness signals

Use the existing getters. Express stays blocked while the cart cannot be read, even after a successful change. Standard checkout entry stays available without an extra message. Matching live totals supply payment and analytics after this tab's first successful refresh; before that they are display-only. If catalog lookup fails, checkout keeps known lines and receives current totals while unresolved new lines stay hidden.

## Risks / Trade-offs

- A failed quantity write can finish after navigation → the store reports it once and Edit and checkout continue with confirmed data.
- The same component can receive a new line snapshot from storage → read the current line at submission and keep option edits separate from confirmed props until success.

## Migration Plan

Ship and, if necessary, roll back with app change `i-30621-get-rid-of-cart-sync`. Remove the obsolete edit and recovery options and update the real-store tests with the app actions. Preserve `IS_CART_SYNCING`, running refresh and payment totals as distinct signals for the later loader integration. Other brand branches need the corresponding consumer changes before release.
