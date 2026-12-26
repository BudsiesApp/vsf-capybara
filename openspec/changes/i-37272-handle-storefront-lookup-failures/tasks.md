# Tasks

## 1. Bulk customization and server rendering

- [ ] 1.1 Update `OrderItemsBulkCustomize.vue` to skip empty SKU searches, publish only a successful list and show existing failure feedback. Test rejected unknown items, failed reload with unfinished work, returned drafts with all products discontinued, partial completion and completion with a discontinued product.
- [ ] 1.2 Inspect initial and post-confirmation failures in the browser. Confirm loading ends, the list survives and neither the empty message nor an order-history redirect appears on error.
- [ ] 1.3 Mark handled story and gift card failures uncacheable in `mixins/story.ts` and `GiftCardConstructor.vue`. Check with render fixtures that each failure sets `no-cache`, healthy renders stay eligible and the existing fallback content remains available.

## 2. Required products and purchase flow

- [ ] 2.1 Use the three form pages' `beforeRouteLeave` flags and the requested SKU or item in `use-product-page` and `use-multi-products-page`. Test entry, product change, late rejection during URL mapping, successful absence, a new form after rush recovery and SSR rejection. Inspect the error page from a custom form and Forevers in the browser.
- [ ] 2.2 Update entry and parent changes in `CrossSells.vue`. Test independently failing lists and an unavailable parent. Verify a late failure after Continue, checkout navigation or a parent switch causes neither redirect nor impressions. Inspect a partial list and an active no-offers cart redirect.
- [ ] 2.3 Separate rejected lookups from incorrect-link feedback in `ExtraChargePurchase.vue`. Check invalid details, missing product and rejected product or rush requests. Inspect the unchanged URL, general message and ability to reload without an earlier cart edit.

## 3. Optional content

- [ ] 3.1 Replace failed lists in `m-related-products.vue` and finish suggestion loading in `orders-history-suggested-items.vue`. Check a product switch and order history with some or no known suggestions; inspect that no stale list or spinner remains.
- [ ] 3.2 Handle optional alteration failure and limit the loading check to initial readiness in `OrderItemCustomize.vue`. Extend `OrderItemCustomize.spec.ts` for absent, rejected and available upgrades. Toggle reactive order loading during a deferred confirmation reload and verify the same mounted wizard advances to the upgrade step. Inspect the form with and without upgrades.
- [ ] 3.3 In `creation-wizard-form.vue` resume draft saving through the customer selection callback. Test a failed restore with page preselection and reload, then an explicit same-product choice and new edits. Verify only the customer choice allows draft replacement and the wizard advances.

## 4. Integration

- [ ] 4.1 Run the affected theme suites in the companion UI app, including existing category tests. Confirm failed initial loads, genuine empty categories, hydration, non-first-page navigation and failed paging still meet `category-loading-feedback`.
