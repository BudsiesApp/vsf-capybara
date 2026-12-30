# Proposal

## Why

Customers lose their answers and uploaded photos when they leave a product form to check another store page and return with Back or Forward. The storefront treats both actions like following a link to start a new customization.

## What Changes

- Resume the same draft available on reload when customers return through browser history, including their current wizard step.
- Keep direct visits and reloads resumable. Keep store links as a way to start fresh and discard the earlier draft.
- Keep submitted entries cleared after a successful add to cart, even when customers return through history.

## Capabilities

### New Capabilities

- `product-form-navigation`: Define when product pages, the Forevers and golf head cover wizards, and Forevers customize later resume or discard a draft.

### Modified Capabilities

## Impact

The theme decides whether to restore a draft in `CustomizableProduct.vue`, `PlushieProduct.vue` and `ForeversCustomizeLater.vue`. The app's existing customization storage, upload handling and cart cleanup remain in place. No API, dependency or data format changes are needed.
