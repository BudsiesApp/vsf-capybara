# Design

## Context

The shared catalog now distinguishes rejected lookups from successful misses. Forms require their main product, while recommendations, upgrade steps and embedded content can be unavailable independently. The application already provides a named `error` route, translated notifications and request-local cache tags.

## Goals / Non-Goals

**Goals:** Reuse the existing page states and keep each decision close to the data it depends on.

**Non-Goals:** No new screens, translations, retry controls or changes to successful custom-product misses. Leave category timing, Affirm, product-description fallback, direct Storyblok pages and optional server-side product blocks alone.

## Decisions

### Publish a bulk list only after success

In `OrderItemsBulkCustomize.vue`, build the next groups locally, skip product search when every SKU is known and publish only after all required requests succeed. Return a success result to the confirmation handler. On error, end loading, keep the mounted form and show the existing translated general error, using the empty-state heading for an initial failure and a notification when the form remains. Only a successful, nonempty list of all customized items can redirect. Count the existing filtered list: requiring every requested SKU would block completion for discontinued products.

### Distinguish prerequisites from optional upgrades

Use the same small browser failure path in `use-product-page` and `use-multi-products-page` for the required lookup promises on entry and watched SKU changes. Capture the route at load start via `useRouter()`, invalidate the attempt on navigation or replacement and replace with the named error route only for the current attempt. Use public router hooks and remove temporary listeners on settlement or disposal. Stop before page-view success handling. Keep successful missing results separate and let server prefetch failures propagate normally.

`OrderItemCustomize.vue` can wait for order details and the existing alteration loader's `isLoading` flag. Waiting for the upgrade object itself never finishes on a miss. Handle a rejected optional load at the loader, retain its `finally` and build the extra step only with an available upgrade. Keep the main product and draft required.

### Use existing local outcomes

- In `ExtraChargePurchase.vue`, retain the explicit parameter, absent-product and customization validation branches. Use the translated general error in the failed product/rush load path and return before replacement or add. Preserve separate cart-update feedback.
- In `CrossSells.vue`, settle the browser parent lookup and each list independently on entry and parent change. Use available products for the current parent, then run the existing impression or cart decision once. A single catch around both lists could redirect while the other is still loading. Preserve SSR prefetch behavior.
- In `m-related-products.vue`, let a failed search reach the existing list replacement with empty items for that type. In `orders-history-suggested-items.vue`, handle lookup rejection and reset loading in `finally`; the computed list already uses available products.

### Mark only incomplete renders

In `mixins/story.ts` and `GiftCardConstructor.vue`, call `addCacheTag('no-cache')` in the existing handled failure branches. The tag is scoped to the current server render. Throwing would discard usable content; disabling caching for the route would penalize healthy requests.

## Risks / Trade-offs

- An optional section can disappear for the affected visit → retain the useful content and log the failed request without adding a retry loop.
- Constructor configuration varies by brand → preserve each configuration and the failure tag during propagation. Budsies and Waggables need the shared category changes with the UI release. The Pals Kit and Bulk Orders changes follow the main merges on their own branches; include optional quote stories before the shared UI reaches Bulk Orders.
