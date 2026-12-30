# Tasks

## 1. Decide whether to restore on page entry

- [ ] 1.1 Add a shared, typed theme `beforeRouteEnter` guard that captures the decision before `next` and reads the browser path only on the client. Cover it with a history-mode router test: direct entry and reload with equal `from.path` and `to.path`, Back and Forward allow restoration; following a link from another page to that same destination after a history return starts fresh.
- [ ] 1.2 Replace the three inline guards in `CustomizableProduct.vue`, `PlushieProduct.vue` and `ForeversCustomizeLater.vue`. Check that each still passes the decision to its forms through `canUsePersistedCustomizationState` and that customize later keeps it across type changes.

## 2. Protect the wizard draft on exit and return

- [ ] 2.1 In the app's `use-customization-state-preservation.ts`, capture additional data before waiting for the mutex and skip saves when a supplied ref yields `undefined`. Extend `customization-state-preservation.spec.ts` to check that a failed restore settles, leaves the draft intact until product selection, then allows saving and cleanup. Keep saves without an additional-data ref working.
- [ ] 2.2 Move URL preselection out of `use-creation-wizard-product-type-step.ts`'s mount hook and wire it to `onPreservedStateUnavailable` in `creation-wizard-form.vue`. In the mounted wizard test in `vertical-steps-restoration.spec.ts`, exercise the real type helper with `?product=dog` and saved Dog and Cat drafts. Control loads so any competing preselection would finish last. Assert only the saved product loads and the type, step, answers and stored draft survive. For a store link, check that cleanup precedes a single Dog selection with no old answers.
- [ ] 2.3 In the app composable, invoke the unavailable callback after cleanup for a draft rejected with `false`. Test that a missing SKU allows URL preselection after removal, and a thrown product or rush lookup keeps the draft and skips preselection. Check that the normal no-draft case still opens the requested type.
- [ ] 2.4 In `creation-wizard-form.vue`, return `undefined` for the new-product wizard's additional data while no SKU is selected. Extend the mounted wizard fixture: reset the current product, let watchers run before destruction, then remount with fresh component state and the same storage. Verify the product, step and answer return. Repeat after successful add to cart and verify the submitted draft stays cleared.
- [ ] 2.5 From the app root run `yarn test:unit:maintained` with the affected router, page, wizard and preservation suites. Confirm they pass together with the app and theme changes.

## 3. Inspect the forms in the browser

- [ ] 3.1 Open `/photo-pillows/create/` from another store page, upload a photo, enter a pet name and choose an accent color. Visit another page, return with Back, then go Back to the previous store page and Forward to the form. Check the three entries on both returns. Follow a store link back from another page and confirm the earlier entries stay absent after reload.
- [ ] 3.2 Open `/forevers/create/?product=dog` from another store page, switch to Cat, upload a photo and enter a name on “Pet Info”. Visit another page and press Back, then leave with Back and return with Forward. Check that Cat, “Pet Info”, the name and photo survive both returns and reload. Leave again and follow a store link to the wizard. Verify the link's starting type and step, with the old Cat selection, progress, name and photo gone both immediately and after reload.
- [ ] 3.3 In `/forevers/customize-later/`, save Cat entries, leave and return through history. Check that Dog opens and reselecting Cat restores its entries. Return via a store link, open only Dog, then reload and check that Cat still has its draft when selected.
- [ ] 3.4 Finish a creation wizard and add the product to the cart. Return through browser history and confirm the submitted draft stays cleared.
