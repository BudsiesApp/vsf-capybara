# Design

## Context

`pages/DetailedCart/OrderSummary.vue` and `cart-line-item.vue` originally used `isCartSyncing` to show the loader and disable the quantity selector. With the app's #37475 change, that flag can clear before the new cart has totals. Customers can reach the cart directly from cross-sells or via its automatic redirect when both product lists are empty.

## Goals / Non-Goals

**Goal:** Keep the summary covered and the detailed cart's quantity selector disabled until the first totals arrive or the refresh ends.

**Non-goals:** Changing the temporary price calculation, the retry message, wallet eligibility, or checkout's separate `o-order-summary.vue`.

## Decisions

Use the same condition for `SfLoader`'s `v-if` and `loading` prop in `OrderSummary.vue` and the quantity selector's `disabled` prop in `cart-line-item.vue`:

```ts
isCartSyncing || (isTotalsSettling && !getPaymentTotals)
```

Map `cart/isTotalsSettling` and `cart/getPaymentTotals` alongside the existing cart sync getter. The first spans methods preparation through response application and clears on failure. The second identifies usable totals for this cart, even while a later refresh runs. The displayed price can come from a local calculation, so it cannot establish that the server has supplied totals.

Both components use `isTotalsSettling` to track the totals refresh independently of analytics readiness, so changes to this getter's timing now affect shoppers too.

**Disable the selector before an edit starts.** The first totals response includes the saved quantity. It can overwrite a local edit before the debounced sync runs, or after the write starts but before Magento confirms it. In the latter case the old cart hash can suppress a new refresh, leaving the cart at two units while Magento has three. `ACustomProductQuantity` already checks `disabled` before emitting either increase or decrease. Bind the condition there rather than trying to repair writes in flight.

Keep `isCartSyncing` alone for Edit, Remove and option controls. Remove and the option controls do not change quantity. Edit can change it, but opening and submitting the product form normally takes longer than the first refresh.

**Keep the overlay's existing click behavior.** It blocks clicks on summary actions without making the group inert. Keyboard activation can still reach checkout, which requests its own totals, or submit a coupon once cart sync ends, as during an existing-cart refresh. Express checkout buttons require usable totals.

Testing only the totals request would leave a gap during methods preparation. Covering every refresh would block “Go to checkout” again after coupon changes and ordinary adds to an existing cart. Keeping the condition local avoids changing shared cart busy flags or adding new state.

## Risks / Trade-offs

- **A temporary amount or retry message may appear beneath the translucent loader.** Missing totals alone never keep the overlay or quantity restriction active after failure.
- **An existing cart with usable totals can still receive a stale quantity during a later refresh.** Extending the restriction to those refreshes would change existing-cart behavior.
- **A slow first refresh can overwrite a quantity change submitted through Edit.** We accept this risk and keep Edit enabled after cart sync. It requires the shopper to open the form, change the quantity and submit it before the first totals arrive.
- **The condition also covers a replacement cart with no usable totals during a refresh.** It uses the current cart's actual readiness, so no first-add marker needs to survive navigation or be reset on cart replacement.
