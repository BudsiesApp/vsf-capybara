# Tasks

## 1. Baseline and dependencies

- [x] 1.1 Before replacing the field, inspect the existing storefront at desktop and phone widths. Retain comparable views of the creation, Order History and bulk customization layouts, including the button, tile proportions, disabled state and warning spacing.
- [x] 1.2 Replace the two forks and six v4 plugins in the theme’s `package.json` with npm `filepond` 5.0.8. Regenerate the consuming app’s `yarn.lock`, verify `yarn install --immutable` succeeds and confirm both files are free of fork references, obsolete plugins and FilePond patches.
- [x] 1.3 Add typed declarations in the app’s `shims.d.ts` for the public extension, template and English locale imports from design §1. Verify the app resolves their shipped types without changing global module resolution.

## 2. File handling and storage

- [x] 2.1 Configure the v5 type, extension and size checks, browser JPEG transform and preview resource from design §2. Verify original JPEG and PDF bytes, PNG/GIF conversion, decodable and undecodable HEIC paths, and rejection of unsupported or oversized input before storage.
- [x] 2.2 Connect `createStoreExtension` to the theme’s `store/ui/artwork-upload.ts` action and unchanged repository. Test the correct product and URL, progress, failure and retry, restoration without a POST and release without a deletion or removal event.
- [x] 2.3 Reject the theme’s pending store operation on abort as in design §3. With the original request still pending, verify the tile disappears, capacity returns, busy clears if no other upload remains and a replacement can upload. Verify a late response never emits addition or completion events.

## 3. Shared field integration

- [x] 3.1 Replace the Vue wrapper and v4 plugins with ordinary imports, one-time `beforeMount` registration, typed refs and per-field options from design §1. Verify the prompt renders without a loading gate and multiple fields initialize independently without SSR or hydration errors.
- [x] 3.2 Adapt the existing widget-facing methods, props and events. Replace v4 mocks in `m-artwork-upload.spec.ts` with virtual Jest mocks for the v5 imports. Test item-before-ID delivery, overlapping completions, uninterrupted busy state, cancellation and retry. Confirm a direct consumer using only addition and removal events still works.
- [x] 3.3 Restore saved entries and derive `file-removed` only from stored ID changes as in design §4. Test removal after a failed preview, Undo and saved-photo removal for exactly one correct ID, and reset and teardown for no removal or re-upload. Exercise the widget with saved and new photos together, replacement, reload, Order History Cancel and gallery `Blob` insertion; verify the resulting value contains exactly the retained IDs.
- [x] 3.4 Reconnect the overlay, Vuex uploader registry and EventBus distribution using stable per-field IDs. Check direct and page-wide drops, highlight and warnings, picker overflow without a new message, single and unlimited fields, disabled state and teardown with two fields.
- [x] 3.5 Add a document paste listener per field (design §3). Verify one pasted photo reaches each enabled field with space once, obeys file rules and leaves disabled and full fields untouched. Paste mixed text and image content into a text field and verify ordinary paste proceeds without an upload.

## 4. Presentation and integration checks

- [x] 4.1 Implement the template, `EntryListView.drag: false`, `noattribution`, icons, statuses, native browse button and styles from design §5. Keep `getCurrentThemeClass()` and one extensible skin selector. Replace v4 selectors in `order-items-bulk-customization-form.vue`. Adapt presentation tests to cover translated text, prompt and button visibility as capacity changes, Order History layout reserves, warning spacing and current accessibility attributes.
- [x] 4.2 Update `e2e-tests/page-model/product/customizable-product.ts` to assert visible “Upload complete” within the relevant field. Check that the existing picker helper still targets “Select File” and that the page model has no v4 selectors.
- [x] 4.3 Inspect the integrated UI in a browser against the baseline, starting with `/custom-pajamas/`. Check desktop and phone widths, all three layouts, empty, progress, completed, full, error, restored and disabled states, absence of a credit link, hover, keyboard activation, accessible title and error, and focus after last removal. Drag tiles sideways and outside the list with a mouse and long-press then swipe on touch; verify IDs and order remain unchanged. Correct differences beyond those in the proposal.
- [x] 4.4 From the app root, run the affected unit suites, `yarn type-check`, lint on changed sources and the storefront build. Verify no new type errors and confirm the built page renders on the server and loads the real uploader in the browser without v4 dependencies or registration errors.
