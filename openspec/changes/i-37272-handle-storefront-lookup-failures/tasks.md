# Tasks

## 1. Bulk customization and server rendering

- [ ] 1.1 Update `OrderItemsBulkCustomize.vue` to skip empty SKU searches, publish only a successful list and show existing failure feedback. Test initial failure, failed reload with unfinished work, empty success, partial completion and completion with a discontinued product.
- [ ] 1.2 Inspect initial and post-confirmation failures in the browser. Confirm loading ends, the list survives and neither the empty message nor an order-history redirect appears on error.
- [ ] 1.3 Mark handled story and gift card failures uncacheable in `mixins/story.ts` and `GiftCardConstructor.vue`. Check with render fixtures that each failure sets `no-cache`, healthy renders stay eligible and the existing fallback content remains available.

## 2. Required products and purchase flow

- [ ] 2.1 Handle failed browser prerequisites in `use-product-page` and `use-multi-products-page`. Test entry, SKU change, late rejection after leaving, successful absence and normal SSR failure propagation. Inspect the error page from a custom form and Forevers in the browser.
- [ ] 2.2 Update both entry and parent changes in `CrossSells.vue`. Test independently failing lists and an unavailable parent. Inspect a partial list and the no-offers cart redirect; verify impressions match displayed lists.
- [ ] 2.3 Separate rejected lookups from incorrect-link feedback in `ExtraChargePurchase.vue`. Check invalid details, missing product and rejected product or rush requests. Inspect the unchanged URL, general message and ability to reload without an earlier cart edit.

## 3. Optional content

- [ ] 3.1 Replace failed lists in `m-related-products.vue` and finish suggestion loading in `orders-history-suggested-items.vue`. Check a product switch and order history with some or no known suggestions; inspect that no stale list or spinner remains.
- [ ] 3.2 Use the optional alteration loader's completion in `OrderItemCustomize.vue` and handle its rejection. Extend `OrderItemCustomize.spec.ts` for failed, absent and available upgrades. Inspect the usable ordered-item form with and without its upgrade step.

## 4. Integration

- [ ] 4.1 Run the affected theme suites in the companion UI app, including existing category tests. Confirm failed initial loads, genuine empty categories, hydration, non-first-page navigation and failed paging still meet `category-loading-feedback`.
