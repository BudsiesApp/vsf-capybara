# Proposal

## Why

Customers lose their answers and uploaded photos when they leave a product form to check another store page and return with Back or Forward. The storefront treats both actions like following a link to start a new customization.

## What Changes

- Preserve the selected product, answers, uploaded photos and step when customers leave a creation wizard.
- Resume the same draft available on reload when customers return through browser history or open the form address directly. Keep store links as a way to start fresh.
- Keep separate Forevers customize later drafts. The page opens on Dog; a store link discards only Dog and the other types opened during that visit.
- Keep submitted entries cleared after a successful add to cart, even when customers return through history.

## Capabilities

### New Capabilities

- `product-form-navigation`: Define when product pages, the Forevers and golf head cover wizards, and Forevers customize later resume or discard a draft.

### Modified Capabilities

## Impact

The theme decides whether to restore a draft in `CustomizableProduct.vue`, `PlushieProduct.vue` and `ForeversCustomizeLater.vue`. The theme's `creation-wizard-form.vue` and the app's `use-customization-state-preservation.ts` also need to prevent a product reset from overwriting the wizard draft. Storage keys, saved data formats, upload handling and cart cleanup stay unchanged.
