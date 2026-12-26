# Proposal

## Why

Several pages treat a failed lookup as an empty list, a bad link or an unfinished load. Bulk customization can send customers away from unfinished work, and incomplete server-rendered pages can outlive an outage in the shared cache.

## What Changes

- Preserve the bulk customization list and decide completion only after a successful reload.
- Route required product failures to the existing error page while the customer is still on the affected form. Continue without unavailable optional upgrades and keep the wizard mounted through confirmation.
- Let the customer choose a product after a failed wizard restore. Only that choice can allow the saved draft to be replaced.
- Keep extra-charge links open on service errors and reserve invalid-link feedback for invalid data or absent products.
- Show available offers and suggestions, clear stale related products and continue to the cart only when no offers remain on the active visit.
- Exclude incomplete story and gift card renders from the shared cache.

## Capabilities

### New Capabilities

- `order-item-customization`: Bulk reload, completion and optional upgrade readiness.
- `custom-product-page-loading`: Required form lookups, navigation ownership and explicit wizard product choice after a failed restore.
- `extra-charge-purchase`: Link validation and service failure feedback.
- `product-recommendations`: Offer, related product and order-history lists.
- `theme-render-cacheability`: Cache eligibility after handled story and gift card failures.

### Modified Capabilities

None. The existing `category-loading-feedback` contract remains in force.

## Impact

Shared Vue pages, form helpers and the story mixin use the UI app's Vuex actions, error route, translations and request-local cache tags. The wizard uses the companion UI change's draft saving control. The Pals Kit and Bulk Orders forms live on their own theme branches.
