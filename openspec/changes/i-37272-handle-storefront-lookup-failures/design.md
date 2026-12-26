# Design

## Context

The shared catalog now distinguishes rejected lookups from successful misses. Forms require their main product, while recommendations, upgrade steps and embedded content can be unavailable independently. The application already provides a named `error` route, translated notifications and request-local cache tags.

## Goals / Non-Goals

**Goals:** Reuse the existing page states and keep each decision close to the data it depends on.

**Non-Goals:** No new screens, translations, retry controls or changes to successful custom-product misses. Leave category timing, Affirm, product-description fallback, direct Storyblok pages and optional server-side product blocks alone.

## Decisions

### Publish a bulk list only after success

In `OrderItemsBulkCustomize.vue`, build the next groups locally, skip product search when every SKU is known and publish only after all required requests succeed. Return a success result to the confirmation handler. On error, end loading, keep the mounted form and show the existing translated general error, using the empty-state heading for an initial failure and a notification when the form remains. Only a successful, nonempty list of all customized items can redirect. Count the existing filtered list: requiring every requested SKU would block completion for discontinued products.

For requested order item IDs, `fetchOrderItemsCustomizationsStates` rejects an empty response. Unknown items therefore follow the failure path. The successful empty state is reached when drafts exist but a successful catalog lookup finds all their products discontinued.

### Distinguish prerequisites from optional upgrades

Use the same browser failure path in `use-product-page` and `use-multi-products-page` for the required product and rush requests on entry and watched SKU changes. Pass the page's leave flag into the helpers. Reuse `isLeavePage` in `CustomizableProduct` and `ForeversCustomizeLater`; set an equivalent flag in `OrderItemCustomize`'s existing `beforeRouteLeave`. This hook runs before global URL mapping. A reused page can change product without leaving, so also compare the requested SKU or item with the current request. Only an active failure may replace the route with `error`. Stop before success hooks, preserve successful misses and let server prefetch failures propagate. The UI app releases the shared rush promise on rejection so a new visit can load afresh.

In `OrderItemCustomize.vue`, wait for order details and the optional alteration loader on initial entry only. Keep the existing ready path when an upgrade is available. Once the form is mounted for this item, reloading order details during confirmation must not make `showForm` false: that would destroy the wizard before it advances. Handle a rejected optional load at the loader, retain its `finally` and offer the extra step only for an available upgrade. Keep the main product and draft required.

### Distinguish a customer choice from page preselection

In `creation-wizard-form.vue`, wrap the selection action passed to the product type buttons. After the customer successfully chooses a product, signal the UI app's draft preservation composable to resume saving for that draft. Keep automatic `setProductType` calls in `use-creation-wizard-product-type-step` outside this callback. Neither preselection nor its resulting step and SKU updates may unlock writes or cleanup after a failed restore.

### Use existing local outcomes

- In `ExtraChargePurchase.vue`, retain the explicit parameter, absent-product and customization validation branches. Use the translated general error in the failed product/rush load path and return before replacement or add. Preserve separate cart-update feedback.
- In `CrossSells.vue`, settle the browser parent lookup and each list independently on entry and parent change. A single catch around both lists could redirect while the other is still loading. Before either redirect or impression reporting, check that `beforeRouteLeave` has not marked the visit as left and the requested parent SKU is still current. Run the existing decision once for that visit only. Preserve SSR prefetch behavior.
- In `m-related-products.vue`, let a failed search reach the existing list replacement with empty items for that type. In `orders-history-suggested-items.vue`, handle lookup rejection and reset loading in `finally`; the computed list already uses available products.

### Mark only incomplete renders

In `mixins/story.ts` and `GiftCardConstructor.vue`, call `addCacheTag('no-cache')` in the existing handled failure branches. The tag is scoped to the current server render. Throwing would discard usable content; disabling caching for the route would penalize healthy requests.

## Risks / Trade-offs

- A failed reload after an accepted confirmation leaves the previous list editable → the general message can prompt a second confirmation. Magento rejects it without submitting twice; the following reload can refresh the list. Accept this possible second error and keep the existing wording.
- After a failed restore, even choosing the same product can replace the draft's photos and answers → only the customer's explicit choice permits replacement. Leaving or reloading after page preselection alone preserves the draft.
- An optional section can disappear for the affected visit → retain the useful content and log the failed request without adding a retry loop.
- Constructor configuration varies by brand → preserve each configuration and the failure tag during propagation. Budsies and Waggables need the shared category changes with the UI release. The Pals Kit and Bulk Orders changes follow the main merges on their own branches; include optional quote stories before the shared UI reaches Bulk Orders.
