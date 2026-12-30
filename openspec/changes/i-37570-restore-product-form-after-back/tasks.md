# Tasks

## 1. Decide whether to restore on page entry

- [ ] 1.1 Add a shared, typed theme `beforeRouteEnter` guard that captures the decision before `next` and reads the browser path only on the client. Cover it with a history-mode router test: direct entry and reload with equal `from.path` and `to.path`, Back and Forward allow restoration; following a link from another page to that same destination after a history return starts fresh.
- [ ] 1.2 Replace the three inline guards in `CustomizableProduct.vue`, `PlushieProduct.vue` and `ForeversCustomizeLater.vue`. Check that each still passes the decision to its forms through `canUsePersistedCustomizationState` and that customize later keeps it across type changes.

## 2. Keep the wizard draft intact during product reset

- [ ] 2.1 In the app's `use-customization-state-preservation.ts`, capture additional data before waiting for the mutex and skip saves when a supplied ref yields `undefined`. Extend `customization-state-preservation.spec.ts` to check that a failed restore settles, leaves the draft intact until product selection, then allows saving and cleanup. Keep saves without an additional-data ref working.
- [ ] 2.2 In the theme's `creation-wizard-form.vue`, return `undefined` for the new-product wizard's additional data while no SKU is selected. Extend the mounted wizard fixture in `vertical-steps-restoration.spec.ts`: reset the current product, let watchers run before destruction, then remount with fresh component state and the same storage. Verify the product, step and answer return. Repeat after successful add to cart and verify the submitted draft stays cleared.
- [ ] 2.3 From the app root run `yarn test:unit:maintained` with the affected router, page, wizard and preservation suites. Confirm they pass together with the app and theme changes.

## 3. Inspect the forms in the browser

- [ ] 3.1 Open `/photo-pillows/create/` from another store page, upload a photo, enter a pet name and choose an accent color. Visit another page, return with Back, then go Back to the previous store page and Forward to the form. Check the three entries on both returns. Follow a store link back from another page and confirm the earlier entries stay absent after reload.
- [ ] 3.2 In `/forevers/create/`, choose a pet type, upload a photo and enter a name on “Pet Info”. Leave for another store page and press Back, then leave with Back and return with Forward. Check the step, type, name and photo on both returns. Confirm a successful add to cart leaves no submitted draft when returning to the form.
- [ ] 3.3 In `/forevers/customize-later/`, save Cat entries, leave and return through history. Check that Dog opens and reselecting Cat restores its entries. Return via a store link, open only Dog, then reload and check that Cat still has its draft when selected.
