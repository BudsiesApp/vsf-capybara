# Design

## Context

Vue does not wait for an asynchronous `beforeMount` before running `mounted`. `BulkorderQuotation` can therefore select an undefined sample, and cached order information can skip the product request entirely. The quotation form currently waits for two stories before requesting quotes.

## Goals / Non-Goals

**Goals:** Order the dependent loads and handle required and optional failures separately using existing Vuex actions and page states.

**Non-Goals:** No changes to quote pricing, submission, cart creation, customer-facing text or API behavior. No automatic retries.

## Decisions

### Resolve the sample in one sequence

Replace the separate `mounted` selection with one sequence for browser entry and server prefetch: obtain matching order information, derive the sample SKU, reuse the matching current or known product or await `product/loadProduct`, then select it and mark the page ready. Existing order information alone cannot establish sample readiness. Do not select a previous order's sample or commit an obsolete browser result. This avoids timers and a second load on hydration.

### Handle failed prerequisites at browser entry

Await product and customer types together in `BulkQuote`, `KeychainQuote` and `PillowQuote`, including browser calls currently started without awaiting. Cover watched SKU changes as well as entry. Use the same error handling for required order, sample and quote requests. Log rejection, end loading, skip success hooks and replace with the existing named `error` route only for the current visit. Capture route identity and the requested SKU or order; invalidate on navigation or a newer load using public hooks. Release temporary listeners on settlement. Keep required server errors on the normal SSR path.

### Keep the two explanations optional

In `o-bulkorder-quotation-form.vue`, start `budsies/loadBulkorderQuotes` independently of the two `storyblok/loadStory` calls. Handle each story rejection separately so the other story can render through its existing conditional. On server failure of a story, mark this response with `addCacheTag('no-cache')`. Keep the quote request required and retain existing initial selection. Catching the whole group would also hide a failed quote request.

## Risks / Trade-offs

- Missing explanatory content → customers can still select a quote and healthy server renders remain cacheable. Merge into `bulkorders-theme` after the main changes and before deploying the shared UI to Bulk Orders. Use the Bulk Orders app branch for this theme's quote actions.
