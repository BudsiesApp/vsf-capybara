# Design

## Context

[`CustomizableProduct.vue`](../../../../pages/CustomizableProduct.vue) selects Images Gallery explicitly or by default. Petsies uses it for `/custom-pajamas/` and `/pillows/create/`, and Budsies for `/buddy-pillows/create/` among others. Budsies Education and Waggables currently have no matching creation routes. Bulk Orders selects Vertical Steps for its sample products. All five theme branches contain the form.

[`form-with-images-gallery.vue`](../../../../components/customization-system/forms/form-with-images-gallery.vue) has one description slot above the price for both viewport sizes. Forevers Customize Later supplies that slot and tracks `blocks/petsies_creation_page_top` itself. Order item customization reuses the form in `CUSTOMIZE` mode without a purchase price.

## Goals / Non-Goals

**Goals:** Keep the [creation content contract](specs/images-gallery-creation-content/spec.md) in the shared theme. Use the same rule for displaying Top and waiting for it.

**Non-Goals:** No Bottom block, route changes, changes to Vertical Steps or Phrase Pillow, new Storyblok components, campaign publication, Magento copy migration or automatic deduplication.

## Decisions

1. **Keep Top inside the default description.** Place a single `MBlockStory` after `._short-description` in the `description` slot fallback. Derive an optional slug from the existing `productSku` only when the form is outside `CUSTOMIZE` mode and the caller supplies no `description` slot. Use the slot’s presence in the setup context, independent of gallery visibility. A sibling outside the slot would append another introduction to Forevers. Per-route switches would duplicate this decision across brands.
2. **Reuse the existing block renderer.** Pass `${productSku.value}_creation_page_top` to `MBlockStory`, which adds `blocks/`. Product Details keeps its separate customization-dependent SKU and parent fallback. The Storyblok integration already handles server rendering, slug changes, empty bodies, Block Reference resolution and reindexing after publication. A second lookup for the reference would repeat that work. Leave the block wrapper free of margins, padding and reserved height so the existing price spacing survives empty responses.
3. **Extend the existing form readiness tracker.** Keep `productSku` as the key and retain the Product Details dependency. Include `blocks/${topStorySlug}` only when the same optional slug mounts `MBlockStory`. Forward its `story-rendered` payload to `onStoryRendered`. The story mixin reports missing and failed loads and ignores superseded loads. The tracker retains unchanged reports, so changing Product Details alone needs no Top reload, forced remount or second readiness event source. Forevers continues to combine its own story with `form-ready`.

## Risks / Trade-offs

- An eligible creation page can incur one additional story lookup, including a miss. Loading it directly avoids a separate existence request. Shared updates follow the storefront’s normal publication and cache refresh cycle.
- Already published Top content becomes visible at rollout. The Pet Pillows copy can overlap with information already on the form. Editors can resolve this without storefront rules that compare text.

## Migration Plan

1. Before releasing Petsies, compare the published [Pet Pillows Top block](https://app.storyblok.com/#/me/spaces/109999/stories/0/0/531837332) with the [Pet Pillows form](https://www.mypetsies.com/pillows/create/). Flag any duplicate shipping or cancellation copy for Petsies editors to resolve.
2. Use normal theme propagation from `petsies-theme` to `budsies-theme`, `budsies-education-theme`, `waggables-theme` and `bulkorders-theme`. Preserve the existing routes, including Bulk Orders’ layout and quantity behavior. No app or payment submodule pointer update is needed.
3. To roll back, restore the previous storefront build for each affected brand. The change writes no content or customer data.
