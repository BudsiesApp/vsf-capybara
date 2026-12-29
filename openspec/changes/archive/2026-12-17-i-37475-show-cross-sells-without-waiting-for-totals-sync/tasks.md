# Tasks

## 1. Cover the summary

- [x] 1.1 In `pages/DetailedCart/OrderSummary.vue`, map `cart/isTotalsSettling` and `cart/getPaymentTotals` and bind both the existing loader's visibility and loading prop to the computed condition in `design.md`. Check that the summary still uses one overlay.
- [x] 1.2 Add a component test beside `OrderSummary.vue` and run it through the app's `yarn test:unit:maintained`. Verify the loader stays active from cart sync into a refresh without totals, disappears on success or failure, and stays off during a refresh alone with usable totals.
- [x] 1.3 Keep the quantity selector's `disabled` prop in `pages/DetailedCart/cart-line-item.vue` on cart sync alone. Check in the merged app that #30060 keeps a quantity changed while totals are pending, and run the focused component tests.

## 2. Inspect the cart in the browser

- [x] 2.1 In the companion app's delayed first-add check, open the cart before totals arrive. Confirm the loader visibly covers the summary and blocks clicks on its actions, then clears to show the updated total and one saved item without a reload.
- [x] 2.2 Inspect a failed first refresh with the cart still present. Confirm the loader clears and “Refresh totals” is usable where offered. With totals available, check that applying and removing a coupon do not cover the summary.
