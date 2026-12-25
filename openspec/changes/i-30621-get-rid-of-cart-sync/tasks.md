# Tasks

## 1. Cart and navigation

- [x] 1.1 Bind `cart-line-item.vue` to the display quantity and dispatch the store action. Remove the optimistic mutation, local debounce and sync calls. Verify two selectors retain waiting values through a totals update while prices and counts follow confirmed lines.
- [x] 1.2 Await the store flush before Edit and flush on other in-app departures except checkout, which owns its entry flush. Test navigation within one second and during a running write, including rejection. Verify one delivery per line and that checkout awaits quantity writes before requesting totals.
- [x] 1.3 Handle removal and success feedback in `DetailedCart.vue`. Verify controls on every line stay inactive during the request, focus and announcement follow confirmation, and a rejection leaves an existing line usable with one error.
- [x] 1.4 Save the displayed quantity on the current plushie. Check confirmed upgrade feedback, rollback on failure and adoption of updated row options.

## 2. Callers and notifications

- [x] 2.1 Keep `ExtraChargePurchase.vue` waiting for the replacement add's result. Extend `ExtraChargePurchase.spec.ts` to verify the existing stop and purchase error on rejected removal, the applicable connection or missing-cart message on failed verification and one navigation on confirmed success.
- [x] 2.2 Show `ServerError.message` without prefixes in `creation-wizard-form.vue`, `form-with-images-gallery.vue`, `phrase-pillow-form.vue` and `vertical-steps-form.vue`. Simplify `get-cart-item-option-error-message.ts` and its tests to use the app's safe error text. Verify a gateway failure shows “Something went wrong. Please try again.” once without request details. Check one rejection notification and no navigation on failure. Run `yarn update-i18n-files` from the app for new translations and verify the resulting keys.
- [x] 2.3 Delay a standard add's recovery pull. Check no early feedback and “Product has been added to the cart!” only on confirmation. Verify duplicate suppression, validation feedback and no success for rejected or unconfirmed adds, edits or quantities.
- [x] 2.4 In `use-add-to-cart.spec.ts` check that forms wait for the add, advance once on confirmation and retain inputs on failure. A replaced cart shows the missing-cart error. Preserve the totals wait for option edits.

## 3. Regression coverage and inspection

- [x] 3.1 Migrate `cart-totals-readiness-real-flow.spec.ts` and `cart-readiness-catalog-refresh.spec.ts` to real direct actions. Run the affected theme tests with the companion app and verify no remaining hashes, merge mocks or `DiffLog` imports. Check slow catalog loads, cached totals, express retry, busy and refresh signals independently. Verify a rejected catalog lookup releases the wait and keeps checkout open with known lines and refreshed totals.
- [x] 3.2 Update “buttons are disabled when item is removing” in `e2e-tests/tests/checkout/cart.spec.ts`. Assert both rows remain visible and disabled while deletion is held, then one remains after the successful response.
- [x] 3.3 Inspect standard and custom adds with lost responses in development. Confirm one pull, normal success on a match and one connection message with the form open on failure.
- [x] 3.4 In the real-store readiness tests, lose a write and fail its recovery read. Verify only express stays blocked until a successful read and refresh. With checkout open in a second tab, verify matching live totals replace 150 with 100 for payment after local success, and remain display-only before it.
