# Proposal

## Why

The companion #37475 change in `vue-storefront` lets customers leave the product page before the new cart has server totals. If they reach the cart immediately, they can see a temporary total and change the quantity before the first response overwrites it.

## What Changes

- Keep the existing detailed cart loader over the totals section while the first totals refresh is pending, even after cart synchronization ends.
- Keep the detailed cart's quantity selectors disabled for the same interval so the first refresh cannot overwrite changes made with those selectors. Edit, Remove and option controls retain their existing rules.
- Release the overlay and quantity selectors on success or failure so customers can edit quantities and use the existing retry when offered.
- Preserve the current loader behavior for carts with totals and for checkout.

## Capabilities

### New Capabilities

- `detailed-cart-totals-loader`: Defines when the detailed cart covers its summary and disables quantity selectors while totals load.

### Modified Capabilities

None.

## Impact

The change affects `pages/DetailedCart/OrderSummary.vue`, `pages/DetailedCart/cart-line-item.vue` and their component tests. Both components use existing cart getters.
