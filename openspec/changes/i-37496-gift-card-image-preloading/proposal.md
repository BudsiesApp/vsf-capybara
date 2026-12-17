# Proposal

## Why

The gift card constructor loads the selected preview in Step 1, but buyers can still wait for thumbnails when they open Step 2 and for new backgrounds when they switch designs. On Petsies this can happen as early as answering Yes to the memorial question.

## What Changes

- On Petsies and Budsies, use the time buyers spend in Step 1 to load the assigned design thumbnails and remaining preview backgrounds on every connection.
- On Petsies, request the first memorial preview at low priority as soon as Step 1 is usable and designs are available, no later than the first thumbnail. Answering Yes can be the buyer's first action.
- Reuse the same resized images across the Step 1 summary and Step 2 picker, including the preview density the browser selects.
- Preserve the initial page load, Step 1 interactivity and immediate navigation. Buyers who advance early see outstanding images appear as they finish.

## Capabilities

### New Capabilities

- `gift-card-design-images`: When the constructor loads and displays design images and how both steps reuse them.

### Modified Capabilities

None.

## Impact

The change belongs to the theme's gift card constructor page, preview and picker on `petsies-theme` and `budsies-theme`. It uses the storefront's existing catalog data and image helpers. Design selection, image sizes, the resize service and other page images stay unchanged. No new dependencies or application API changes are needed.
