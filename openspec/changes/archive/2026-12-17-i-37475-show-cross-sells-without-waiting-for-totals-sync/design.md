# Design

## Context

`pages/DetailedCart/OrderSummary.vue` originally used `isCartSyncing` to show the loader. With the app's #37475 change, that flag can clear before the new cart has totals. Customers can reach the cart directly from cross-sells or via its automatic redirect when both product lists are empty.

## Goals / Non-Goals

**Goal:** Keep the summary covered until the first totals arrive or the refresh ends, without making shoppers wait for totals to change a quantity.

**Non-goals:** Changing the temporary price calculation, the retry message, wallet eligibility, or checkout's separate `o-order-summary.vue`.

## Decisions

Use the same condition for `SfLoader`'s `v-if` and `loading` prop in `OrderSummary.vue`:

```ts
isCartSyncing || (isTotalsSettling && !getPaymentTotals)
```

Map `cart/isTotalsSettling` and `cart/getPaymentTotals` alongside the existing cart sync getter. The first spans methods preparation through response application and clears on failure. The second identifies usable totals for this cart, even while a later refresh runs. The displayed price can come from a local calculation, so it cannot establish that the server has supplied totals.

The summary uses `isTotalsSettling` to track the totals refresh independently of analytics readiness, so changes to this getter's timing now affect shoppers too.

**Keep `isCartSyncing` alone for the quantity selector.** The app's #30060 change protects a quantity changed while totals are pending, so the selector does not need to wait for them:

- A changed item is marked as modified, and `createTotalsItemUpdate` leaves the quantity of a modified item unchanged when totals are applied.
- When Magento accepts the write, `processUpdateServerItemResponse` in `mergeActions.ts` starts a new totals refresh number, so a response requested earlier is ignored. The synchronization then requests new totals.
- A modified item requires a synchronization even if the cart hash matches.
- `cart-line-item.vue` schedules its debounced synchronization also while another one runs, and the app queues it behind the running one.

Edit, Remove and option controls also keep `isCartSyncing` alone. Edit saves through `cart/editItem`, which marks the item in the same way.

**Keep the overlay's existing click behavior.** It blocks clicks on summary actions without making the group inert. Keyboard activation can still reach checkout, which requests its own totals, or submit a coupon once cart sync ends, as during an existing-cart refresh. Express checkout buttons require usable totals.

Testing only the totals request would leave a gap during methods preparation. Covering every refresh would block “Go to checkout” again after coupon changes and ordinary adds to an existing cart. Keeping the condition local avoids changing shared cart busy flags or adding new state.

## Risks / Trade-offs

- **A temporary amount or retry message may appear beneath the translucent loader.** Missing totals alone never keep the overlay active after failure.
- **The summary can briefly show the total of the previous quantity.** If totals arrive between a quantity change and its debounced synchronization, the new quantity stays and the total follows after that synchronization. This also happens in a cart that already has totals.
- **The condition also covers a replacement cart with no usable totals during a refresh.** It uses the current cart's actual readiness, so no first-add marker needs to survive navigation or be reset on cart replacement.
