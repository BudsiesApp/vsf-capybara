# Design

## Context

Vue does not wait for an asynchronous `beforeMount` before running `mounted`. `BulkorderQuotation` can therefore select an undefined sample, and cached order information can skip the product request entirely. The quotation form currently waits for two stories before requesting quotes.

## Goals / Non-Goals

**Goals:** Order the dependent loads and handle required and optional failures separately using existing Vuex actions and page states.

**Non-Goals:** No changes to quote pricing, submission, cart creation, server-side customer type loading, customer-facing text or API behavior. No automatic retries.

## Decisions

### Resolve the sample in one sequence

Replace the separate `mounted` selection with one sequence for browser entry and server prefetch: obtain matching order information, derive the sample SKU, reuse the matching current or known product or await `product/loadProduct`, then select it and mark the page ready. Existing order information alone cannot establish sample readiness. Do not select a previous order's sample or commit an obsolete browser result. Treat a sample missing from a successful search as a failed required load. This avoids timers and a second load on hydration.

### Handle failed prerequisites at browser entry

In `BulkQuote`, `KeychainQuote` and `PillowQuote`, only the product gates browser entry and watched SKU changes. Start `fetchCustomerTypes` separately and log its rejection. The final question is optional and accepts an empty answer; the form can open without those choices. Keep the existing server prefetch behavior.

The current product is shared between pages. Load the product with `setCurrent: false`, then select it and run the success hook only while the visit is active. Otherwise a late response would replace the sample of an open quotation and remove its form.

For failed product, order, sample and quote requests, log the failure and skip success hooks. Replace with the named `error` route only while the visit is active. Set a leave flag in each page's existing `beforeRouteLeave`, which runs before global URL mapping. A reused page can switch products or orders without leaving, so also compare the captured SKU or order ID with the current one. Have the child `o-bulkorder-quotation-form` report a failed quote load with its requested order ID to `BulkorderQuotation`, where the live leave flag and order ID control the redirect. Keep required server errors on the normal SSR path.

### Keep the two explanations optional

In `o-bulkorder-quotation-form.vue`, start `budsies/loadBulkorderQuotes` independently of the two `storyblok/loadStory` calls. Handle each story rejection separately so the other story can render through its existing conditional. On server failure of a story, mark this response with `addCacheTag('no-cache')`. Keep the quote request required and retain existing initial selection. Catching the whole group would also hide a failed quote request.

## Risks / Trade-offs

- The store keeps one order → after a history jump between two quotations, a late response for the previous order can blank the page. A reload fixes it.
- Missing explanatory content → customers can still select a quote and healthy server renders remain cacheable. The branch contains the shared theme changes. Merge it into `bulkorders-theme` before deploying the shared UI to Bulk Orders. Use the Bulk Orders app branch for this theme's quote actions.
