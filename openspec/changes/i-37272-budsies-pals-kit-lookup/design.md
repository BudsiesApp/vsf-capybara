# Design

## Context

`BudsiesPalsKitProduct.vue` issues one search for the kit and the product supplying hospital choices. Its `loadData` also throws separately when a successful search lacks the kit. Both server prefetch and browser entry use that method.

## Goals / Non-Goals

**Goals:** Distinguish a rejected search from the existing missing-kit path and keep failures local to the active visit.

**Non-Goals:** No change to hospital filtering, successful misses, server prefetch, analytics payloads or shared product loading.

## Decisions

Handle only the combined search rejection in the browser. Log it, settle the failed load and stop before product selection, visit hooks and the `beforeMount` impression. Set a leave flag in the existing `beforeRouteLeave`, which runs before the next URL is mapped. Check that flag before replacing with the named `error` route. The kit has a fixed SKU, so it needs no product-change listener. Preserve SSR rejection and reuse the hydrated kit. Catching the entire method would misclassify the explicit missing-kit exception.

## Risks / Trade-offs

- The kit page has its own two-product contract → keep this small branch-specific change independent of the shared single-product helper. Merge into `budsies-theme` after the main changes and retain the shared category fixes when releasing the UI.
