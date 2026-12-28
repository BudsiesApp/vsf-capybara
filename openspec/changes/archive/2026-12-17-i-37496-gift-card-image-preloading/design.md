# Design

## Context

`GiftCardConstructor.vue` mounts a summary in Step 1 and a separate `ConstructorPreviewPanel` in Step 2. Both render `ConstructorPreview`, whose fluid and canvas layers share one responsive background. The picker exists only in Step 2. The catalog normally arrives through `asyncData`; the page also handles a product arriving after mount.

## Goals / Non-Goals

**Goals:** Use the browser's image selection and cache for the [design images](specs/gift-card-design-images/spec.md). Keep the work local to the constructor and independent of validation and navigation.

**Non-Goals:** Changing the storefront's `gift-card-constructor` selection rules, `gift-card-preview-rendering` text and font behavior, shared `BaseImage` defaults or catalog requests.

## Decisions

### Share the sources with the visible components

Extract the existing `getThumbnailPath` calls into theme helpers used by the picker, preview and background loading. Retain `am_gift_card`, the design's exported width and height for 1x, and twice each dimension for 2x. Keep the 256 px thumbnail width. Petsies rounds the proportional height and passes the preview candidates to `BaseImage` through `fallbackSrcset`; Budsies uses a fixed 171 px thumbnail height and a native `img` with `srcset`. Preserve each branch's rendering when integrating the change. Set `lazy` to false for Petsies picker thumbnails so mounting the picker can display every loaded image immediately, including those outside the viewport.

### Schedule once from the mounted page

In a small theme composable, start from `onMounted` and take the first nonempty adapted `designs` list, watching until it arrives if necessary. Use catalog order independently of the reactive Petsies picker order so Yes, manual picks and Back do not restart preloading.

An idle main thread can coincide with a hero image still downloading. Once the list is available, wait for a one-time `window` `load` event unless `document.readyState === 'complete'` (including client-side navigation). Then schedule one `requestIdleCallback`, falling back to `setTimeout(..., 0)` where unsupported. On unmount, remove any pending listener and cancel any scheduled callback. Only speculative work waits; visible images and controls keep their normal behavior.

Issue all requests in that callback without awaiting responses. On Petsies, request the first `isMemorial` preview first because Yes is the first control. Then request all thumbnails, followed by every other preview in catalog order. Budsies requests all thumbnails followed by all previews in catalog order. Include the selected background like any other design: the browser can reuse it without consulting summary visibility. Leave the picker order intact.

### Let the browser choose and reuse the image

For each background request use a detached `Image` with `fetchPriority = 'low'`, assigning the same `srcset` as the visible preview before assigning `src`. Thumbnails use only their single `src` at low priority. This lets the browser select the right candidate under its own density and data policies. Guessing from `devicePixelRatio` or fetching both variants can waste a download. Identical image requests share the browser's in-flight work and cache. No application cache, completion state or changes to Next are needed.

## Risks / Trade-offs

- Buyers who leave early may download unused designs, including on metered connections. Limit background work to the assigned images in the sizes actually displayed.
- The browser controls scheduling, cache retention and decoding. A buyer can click Yes or Next before `load` or before preloading finishes. The visible image then loads on demand and the buyer can continue immediately. A client-side route change on an already loaded document has no new window `load` event, so the idle callback can overlap newly inserted images on that route.
