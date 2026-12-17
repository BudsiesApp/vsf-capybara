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

Use a small theme composable with the existing adapted `designs` list. On the client after mount, take the first nonempty list, watching until it arrives if necessary. Use the catalog order, independent of the reactive Petsies picker order. This avoids restarting on Yes, manual picks or Back. Keep browser calls behind the client lifecycle and `!isServer`. Server-side preload links would put extra requests on the initial page load; mounting the entire picker early would also add rendering work.

Once Step 1 has painted and can accept input, start the low-priority requests. On Petsies the memorial question is the first control, so request the first `isMemorial` preview immediately before the thumbnails in the same batch. Budsies starts with the thumbnails. Keep the catalog order intact.

Schedule only the remaining backgrounds at browser idle time (`requestIdleCallback`, or a deferred task where unsupported), without waiting for the first batch to finish. Exclude the early memorial request and skip any background already requested by the visible preview. If the summary is absent, include its design too. Cancel deferred work on unmount.

### Let the browser choose and reuse the image

For each background request use a detached `Image` with `fetchPriority = 'low'`, assigning the same `srcset` as the visible preview before assigning `src`. Thumbnails use only their single `src` at low priority. This lets the browser select the right candidate under its own density and data policies. Guessing from `devicePixelRatio` or fetching both variants can waste a download. Identical image requests share the browser's in-flight work and cache. No application cache, completion state or changes to Next are needed.

## Risks / Trade-offs

- Buyers who leave early may download unused designs, including on metered connections. Limit background work to the assigned images in the sizes actually displayed.
- The browser controls scheduling, cache retention and decoding. A fast buyer or slow connection can outrun background loading. Visible images load normally in that case, and the buyer can continue immediately.
