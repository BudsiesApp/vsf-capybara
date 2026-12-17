# Tasks

## 1. Share design image sources

- [ ] 1.1 Extract the preview and thumbnail sources from `ConstructorPreview` and `ConstructorPreviewPanel` into theme helpers. Keep both preview layers on the same candidates and make the Petsies picker thumbnails eager. Check the rendered URLs, density descriptors and wide-card proportions in the existing component or page tests.

## 2. Load images while the buyer uses Step 1

- [ ] 2.1 Connect a client-only composable to the constructor's assigned designs after mount. Test that a populated or late catalog starts one low-priority batch, SSR starts none and leaving the page cancels pending callbacks.
- [ ] 2.2 Use the shared sources and native density selection. Test that Petsies requests the first memorial preview no later than the first thumbnail and excludes it from the remaining previews at idle. Check reuse of the visible preview and unchanged picker order. Use controlled callbacks to check that Next works with requests outstanding and that returning to Step 1 does not restart preloading.

## 3. Inspect the integrated constructor

- [ ] 3.1 In a browser with an initially empty cache and caching enabled, inspect `/giftcards/` at 1x and 2x. Check the request timeline against first paint and Step 1 usability. On Petsies, click Yes as the first action and confirm that the memorial preview appears immediately in the summary and again when Step 2 opens. Compare the downloaded URLs with the displayed images' `currentSrc` through Next, design changes and Back. Confirm immediate display after normal Step 1 use, one transfer per chosen variant and immediate navigation when advancing early.

## Workflow follow-up

- When propagating to `budsies-theme`, retain its native images and 256 × 171 thumbnails. Check that thumbnails load first, remaining previews load at idle and navigation stays immediate.
- Verify the gift card constructor on both production storefronts after release.
