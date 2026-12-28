# Design

## Context

`components/molecules/m-artwork-upload.vue` currently binds a Vue 2 wrapper to FilePond 4. The wrapper registers `FilePond` globally, which would capture the new `<file-pond>` element. The field also joins three existing flows: the customization widget’s saved value, the page-wide drop registry and the app’s multipart upload repository. They need a stable interface while the implementation changes.

## Goals / Non-Goals

**Goals:** Keep FilePond responsible for its file list, validation, scheduling and retries. Adapt its supported extension points to the [artwork upload contract](specs/artwork-upload/spec.md) in the theme. Keep product data, pending work and callbacks local to each field.

**Non-goals:** A new Vue wrapper, a second upload queue, changes to the server or saved value format, a HEIC decoder, preserving PNG transparency, a redesign, new translations of FilePond’s English messages, or a fallback for older iOS.

## Decisions

### 1. Register the npm web component once on the client

Use the unmodified `filepond` npm release 5.0.8 and its public exports. Remove `vue-filepond`, all six `filepond-plugin-*` dependencies and their imports together. The official wrapper targets Vue 3 and FilePond 4; retaining v4 would require a height patch or changing the default tile shape.

Use ordinary static imports. FilePond 5.0.8 can load during SSR. Run `defineFilePond` once with common locale and tile options in the browser’s `beforeMount` hook, before Vue first assigns element properties. Render the field and its prompt without waiting for another download. Keep browser-only operations inside client hooks and handlers.

Keep the field’s root, slot, drop overlay and warnings. Bind `entries` and `extensions` as DOM properties. Keep those inputs stable across ordinary renders so Vue does not reset a live selection. Use typed setup refs for the element, overlay, drop zone and browse button. Separate the reusable Vue logic into a composable and the transform, storage and tile definitions into focused TypeScript helpers.

Webpack resolves FilePond’s import exports. The app’s `moduleResolution: node` cannot resolve the package subpaths, so declare `filepond/extensions`, `filepond/templates` and `filepond/locales/en-gb.js` in the app’s `shims.d.ts`, re-exporting the corresponding shipped types. Keep runtime imports on public paths. Jest cannot resolve the import-only exports either. Use virtual mocks (`{ virtual: true }`) for `filepond` and the imported subpaths in affected unit tests; use the browser to exercise the actual package.

### 2. Use native validation and a browser-oriented JPEG transform

Configure `accept` with GIF, JPEG, PNG, HEIC, HEIF and PDF MIME types and their extensions (`.gif`, `.jpg`, `.jpeg`, `.png`, `.heic`, `.heif`, `.pdf`). FilePond skips its MIME check on an empty type, so run `FileExtensionValidator` for such files only (`shouldValidate`): a typed file is judged by its MIME type, whatever its name (`.jfif`, `.jpe`). Include `FileSizeValidator` with `max-size="20MB"`; reject invalid input before preview or storage. For files with an empty type, use the known extension when deciding whether to convert or preview them.

Use `createTransformExtension` for non-JPEG images. FilePond’s `ImageBitmapTransform` loses orientation and rejects HEIC in browsers without a decoder. Decode with a browser image and object URL, revoke the temporary URL, draw at the oriented natural dimensions, then encode a `.jpg` file with `image/jpeg`. Keep the existing iOS canvas ceiling of 4096 × 4096 pixels by scaling proportionally when the pixel count exceeds it. Pass JPEGs and PDFs through unchanged. If the browser cannot decode an accepted image, retain the original. If it can decode it but gives no canvas context or encoded result, fail the transform: a canvas without a context encodes as a black picture. `ObjectURLResource` revokes a preview URL only when its entry is removed, so the field revokes the remaining ones when it is destroyed. Use `ObjectURLResource` and a plain image in the tile for browser-oriented previews; omit the image for PDF and undecodable HEIC. This avoids shipping a decoder or patching the library.

### 3. Keep the existing upload transport and result contract

Use `createStoreExtension` with field-specific callbacks and automatic storage (`shouldStore`). Dispatch the upload through the theme’s `ui` artwork upload store, passing the existing injected repository and progress callback as action inputs. Keep files and callbacks out of Vuex state. Reuse `FileProcessingRepository.uploadFile` with `ImageType.Artwork`, the configured URL and product ID. This is the existing multipart transport with progress, response validation and item construction; the generic fetch-based task queue has no upload progress callback. Do not copy the prototype’s HTTP client or make requests in the component.

Handle cancellation in the theme’s `storeEntry`. Race the unchanged upload promise against rejection on the task’s `AbortSignal`. Reject with `signal.reason` so FilePond recognizes the abort, removes the tile and frees its slot immediately. Detach the listener on settlement. Only the winning upload result can trigger `file-added`; keep progress and results from a cancelled request out of the field. The underlying request can finish as it does today. This avoids changing the shared repository or Axios transport. Preserve retry for genuine failures.

On success, emit `file-added` with the complete item and return its ID to FilePond. Emit `file-processed` once for the corresponding new stored ID, after `file-added` and before clearing busy. `useFilesUpload` needs the item first and looks it up by ID to produce the form value. Deliver distinct completions in order so the parent value can propagate between updates, including when two files finish together. Restoring an existing ID never emits an addition or completion.

Let automatic store mode remove the released entry on Undo. `releaseEntry` only acknowledges release; it performs no server deletion and emits no events. FilePond can call it during reset and skip it after a failed preview. Derive customer removals solely from the selection changes below.

### 4. Derive activity and capacity from entries

Use `entrieschange` for the whole field, including off-screen entries. FilePond’s aggregate busy flag can go idle between stages and its virtualized tile list can omit files. Treat a new entry as pending until it has a stored value, a terminal error, cancellation or removal. Include queued work and retry, and keep `is-busy-changed` continuous until the last pending entry settles. Preserve the widget’s `widget-busy-changed` forwarding and existing form guards.

Map `initialItems` to `{ src: url, state: { value: id, load: true } }` for `restoreEntry`. Load the existing resource as a named file for preview through the storage adapter, respecting cancellation. Preserve the widget-facing `getFiles()` projection with `serverId`, `initFiles()` for external restoration or reset and `uploadFiles()` for programmatic input. Avoid feeding ordinary parent echoes back into `entries`, which can replace pending files or upload a saved photo again. Reinitialization and teardown must not emit customer removals.

Compare stored IDs (`state.value`) between successive `entrieschange` snapshots, including saved entries whose preview failed. Update the snapshot before notifying the parent. Emit `file-removed` once per ID that disappeared. When applying an initial selection or external reset, discard the previous snapshot before assigning `entries` and take the replacement as the new baseline without emitting removals. Stop tracking on teardown. Entries cancelled before receiving an ID have no stored value to remove.

Set the effective limit to one for single fields, otherwise the configured maximum or unlimited. Let the picker take the first files that fit. Disable FilePond drop handling (`nodrop`); keep the theme’s highlight, direct drop (handled on the field root, so a full or disabled field consumes it) and `useBulkImagesUpload` distribution with its existing warning paths. Route programmatic files through the public entry API, respecting remaining capacity. Wrap a gallery `Blob` as a `File` with its original MIME type and a matching extension. Use a stable numeric ID per mounted field for `ui/registerUploader`, capacity updates, EventBus routing and unregistration, replacing the wrapper’s private `_uid`. Keep the existing unlimited-field drop allocation separate from the picker limit. Clean up handlers and warning timers on teardown.

Each field listens for `paste` on the document and passes `clipboardData.files` to `insertEntries`. FilePond’s `ClipboardSource` is not used: in WebKit, 5.0.8 reads pasted files through `webkitGetAsEntry().file()` without an error callback, so an in-memory image never loads. The listener checks the current disabled state and available space, and ignores a paste targeting a text input, textarea or editable content. This leaves the browser’s paste untouched even if the clipboard also includes a file. Each eligible field receives the photo independently through the normal validation and storage pipeline. Keep the existing photo in a full single-photo field. Page-wide drop distribution does not apply to paste.

### 5. Keep brand styling and accessibility in the theme

Use a real `type="button"` with `data-browse`, the existing `SfButton` secondary styles and text bindings for the prompt and action. Render both prompt and button only while the field has room. Set `noattribution` to keep the credit link hidden. Bind supplied `aria-labelledby`, `aria-describedby` and `aria-invalid` directly, including updates and clearing. Restore focus after Vue renders the browse button on last removal. Keep the Order History limit warning’s polite live region and zero empty spacing.

Set `EntryListView.drag` to `false` alongside the tile template and icons. `nodrop` controls incoming files only. FilePond 5 is a form-associated element that reports any entry error to the surrounding form, so point its `form` attribute at a form that does not exist; the field keeps its own validation. Its tile buttons stay keyboard-operable while the element is disabled, so make the element `inert` for that time. That also hides the tiles from screen readers, so a disabled field with photos states their number in an `sr-only` line beside the element, as plain text that does not talk over the Order History status. Disabling tile drag separately keeps a mouse drag or a long touch followed by a swipe from moving or deleting artwork.

Customize the public entry template, locale, icons, CSS properties and `::part()` selectors. Keep default image-driven tile heights and the existing Order History container query, reserved rows and square tiles. A disabled field clears the overlay FilePond lays over its photos (`--entry-overlay-color`) and fades the tile buttons. Set `container-type: normal` on `::part(entry)` so Safari 17 includes the image height. Replace `order-items-bulk-customization-form.vue`’s v4 selectors with styles targeting the theme-owned uploader and label. Keep the 7rem minimum, stacked label, gap and centered button.

Keep `getCurrentThemeClass()` on the root. Group the skin’s frame, background and status colours in one `&.-skin-petsies` block using the theme variables. Keep layout rules shared. A brand can then add a single selector such as `&.-skin-budsies,` next to `&.-skin-petsies` during its merge. Do not scatter skin checks across the tile, script or callers.

## Risks / Trade-offs

- **Browser-specific image decoding and sizing** → Compare the actual storefront at desktop and phone widths, including desktop Safari. Before review, verify on a real iPhone that the same rotated photo arrives upright via Photo Library as JPEG and via Current or Choose File as HEIC converted to JPEG. Check the stored output and the preview. WebKit emulation cannot establish that result.
- **Compatibility and size** → Accept the bundle growth and visual differences in the [proposal](proposal.md). No compatibility work or testing for iOS through 16.3, physical Android check or investigation of the Linux WebKit 16.4 engine crash is included.
- **Branch divergence** → Budsies and Budsies Education already use setup refs. All four other branches add a skin selector to the old styles. The expected merge resolution keeps the new typed refs and the brand’s one additional skin selector. Existing direct quote consumers need only the props and addition/removal events. Their submission policy is outside this change.

## Migration Plan

Coordinate the theme manifest with the consuming app’s regenerated `yarn.lock` and TypeScript declarations. CI installs with `yarn install --immutable`. The Petsies app builds Petsies, Budsies, Budsies Education and Waggables themes, so their manifests must match the lockfile at rollout.

All work on other branches is separate. Bulk Orders has its own app and theme branches and needs both changes together. Its later integration includes the `.filepond--file-status-main` locator replacement in `e2e-tests/page-model/bulk-quote/quote-order.ts`, the quote form visual check and a tested guard against submission during upload. Keeping a legacy class solely for that test would couple production markup to a removed dependency.

Roll back the matching theme and app revisions together if needed. No stored artwork migration is required.
