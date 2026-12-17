# Tasks

## 1. Share design image sources

- [ ] 1.1 Extract the preview and thumbnail sources from `ConstructorPreview` and `ConstructorPreviewPanel` into theme helpers. Keep both preview layers on the same candidates and make the Petsies picker thumbnails eager. Check the rendered URLs, density descriptors and wide-card proportions in the existing component or page tests.

## 2. Load images while the buyer uses Step 1

- [ ] 2.1 From `onMounted`, wait for assigned designs and document load. Use controlled events and timers to verify no batch is scheduled before `load`, an already complete document needs no new event, a late catalog still triggers once, and unmount removes pending work. Check one idle callback or the `setTimeout` fallback.
- [ ] 2.2 In that callback, use the shared sources and native density selection for one low-priority batch. Verify the first Petsies memorial preview precedes all thumbnails, then the other previews follow in catalog order. Cover every design once per image type, unchanged picker order, immediate Next with requests outstanding and no restart on Back.

## 3. Inspect the integrated constructor

- [ ] 3.1 In a browser with an initially empty cache and caching enabled, inspect `/giftcards/` at 1x and 2x. Check Step 1 usability and confirm speculative requests begin after the hero and document load. On Petsies, click Yes as the first action and confirm that the memorial preview appears immediately in the summary and again when Step 2 opens. Compare the downloaded URLs with the displayed images' `currentSrc` through Next, design changes and Back. Confirm immediate display after normal Step 1 use, one transfer per chosen variant and immediate navigation when advancing early.

## Workflow follow-up

- When propagating to `budsies-theme`, retain its native images and 256 × 171 thumbnails. Check that one idle callback after document load requests thumbnails first and all previews next, and that navigation stays immediate.
- Verify the gift card constructor on both production storefronts after release.
