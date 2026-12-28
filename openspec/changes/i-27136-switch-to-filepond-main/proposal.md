# Proposal

## Why

The storefront maintains forks of FilePond 4 and its Vue wrapper to keep photo tiles at the right height and support Vue 2.7. FilePond 5 provides a web component and extension points that let us keep the storefront experience while taking updates from npm.

## What Changes

- Replace both forks and the six FilePond 4 plugins with unmodified FilePond 5.
- Keep the shared artwork field’s appearance, accessibility, upload controls, saved photos and interaction with forms on product creation pages, in Order History and in bulk order-item customization. Preserve each file type’s upload and preview behaviour, including rotated iPhone photos.
- Keep photo paste working in every enabled field with room. Leave ordinary text editing alone, even when the clipboard also includes an image. Keep tiles in place during dragging or scrolling, and free the slot immediately when the customer cancels an upload.
- When a picker selection exceeds the remaining capacity, accept the first files that fit without an extra message. Converted PNG and GIF tiles show the JPEG size. Progress starts at “Uploading 0%” and long text may truncate on narrow phone tiles. In multi-photo fields and in every Order History field, the tile of a failed or rejected file shows the error without the file name and size, and a rejected file also shows the error headline. In a narrow single-photo field outside Order History, the tile of a rejected file shows the file name and the error headline. In a disabled field, a screen reader gets the number of photos, counting a rejected file still in the field, but no longer the tiles with their file names or the disabled button.
- **BREAKING**: FilePond 5 requires iOS 16.4 or newer. Customers on older iOS versions lose the uploader and cannot add products that require it to the cart.

## Capabilities

### New Capabilities

- `artwork-upload`: Shared artwork selection, processing, restoration, presentation and form integration.

### Modified Capabilities

None. The existing Order History panel and gallery page requirements stay in force.

## Impact

The theme owns `MArtworkUpload`, its Vuex integration, bulk customization styles, its dependency manifest, unit tests and the customizable product Playwright page model. The consuming app changes only its Yarn workspace lockfile and TypeScript declarations for FilePond’s public subpaths. The uploader’s JavaScript is expected to grow from about 52 KB to 93 KB gzipped. The upload repository, API, stored data and downstream processing stay unchanged.

This change targets only the `petsies-theme` line. Keep each brand’s skin selectable with one additional selector and preserve the existing component interface, including for the Stuffed Animal Pros quote form. Work on other branches, including the quote form’s submission guard, tests and visual check, is outside this change.
