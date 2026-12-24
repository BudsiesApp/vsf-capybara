# Tasks

## 1. Cover the summary and protect quantity changes

- [x] 1.1 In `pages/DetailedCart/OrderSummary.vue`, map `cart/isTotalsSettling` and `cart/getPaymentTotals` and bind both the existing loader's visibility and loading prop to the computed condition in `design.md`. Check that the summary still uses one overlay.
- [x] 1.2 Add a component test beside `OrderSummary.vue` and run it through the app's `yarn test:unit:maintained`. Verify the loader stays active from cart sync into a refresh without totals, disappears on success or failure, and stays off during a refresh alone with usable totals.
- [x] 1.3 In `pages/DetailedCart/cart-line-item.vue`, bind the quantity selector's `disabled` prop to the same condition as the summary loader. Check that only the selector gains the extra wait and that Edit, Remove and option controls still follow cart sync alone.
- [x] 1.4 Extend `cart-line-item.spec.ts` with a product that allows quantity changes. Verify that cart sync and a pending refresh without usable totals each disable the selector, that it becomes usable again on success and on failure without totals, and that a refresh alone with usable totals leaves it enabled. Run the focused component tests through the app's `yarn test:unit:maintained`.

## 2. Inspect the cart in the browser

- [x] 2.1 In the companion app's delayed first-add check, open the cart before totals arrive. Confirm the loader visibly covers the summary and blocks clicks on its actions, then clears to show the updated total and one saved item without a reload.
- [x] 2.2 Inspect a failed first refresh with the cart still present. Confirm the loader clears and “Refresh totals” is usable where offered. With totals available, check that applying and removing a coupon do not cover the summary.
- [x] 2.3 With the first totals held, try increasing the quantity from two to three. Confirm the quantity stays at two and no quantity write starts after the debounce interval. Release totals, increase to three and verify the settled quantity and total match the server response.
