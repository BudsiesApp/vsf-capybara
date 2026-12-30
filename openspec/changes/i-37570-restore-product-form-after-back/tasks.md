# Tasks

## 1. Decide whether to restore on page entry

- [ ] 1.1 Add a shared, typed theme `beforeRouteEnter` guard that captures the decision before `next` and reads the browser path only on the client. Cover it with a focused history-mode router test: initial entry, Back and Forward allow restoration; following a link from another page to that same destination after a history return starts fresh.
- [ ] 1.2 Replace the three inline guards in `CustomizableProduct.vue`, `PlushieProduct.vue` and `ForeversCustomizeLater.vue`. Check that each still passes the decision to its forms through `canUsePersistedCustomizationState`. Run the new test and existing page and customization preservation tests with `yarn test:unit:maintained` from the app root.

## 2. Inspect the forms in the browser

- [ ] 2.1 Open `/photo-pillows/create/` from another store page, upload a photo, enter a pet name and choose an accent color. Visit another page, return with Back, then go Back to the previous store page and Forward to the form. Check the three entries on both returns. Follow a store link back from another page and confirm the earlier entries stay absent after reload.
- [ ] 2.2 In `/forevers/create/`, choose a pet type, upload a photo and enter a name on “Pet Info”. Inspect the wizard after a history return: it resumes on “Pet Info” with the type, name and upload intact. Confirm a successful add to cart leaves no submitted draft when returning to the form.
