# Proposal

## Why

The companion #37475 change in `vue-storefront` lets customers leave the product page before the new cart has server totals. If they reach the cart immediately, they can see a temporary total.

## What Changes

- Keep the existing detailed cart loader over the totals section while the first totals refresh is pending, even after cart synchronization ends.
- Keep the quantity selectors, Edit, Remove and option controls on their existing rules: they wait for cart synchronization, not for totals.
- Release the overlay on success or failure so customers can use the existing retry when offered.
- Preserve the current loader behavior for carts with totals and for checkout.

## Capabilities

### New Capabilities

- `detailed-cart-totals-loader`: Defines when the detailed cart covers its summary while totals load, and that quantity selectors do not wait for totals.

### Modified Capabilities

None.

## Impact

The change affects `pages/DetailedCart/OrderSummary.vue` and its component test. It uses existing cart getters and relies on the app's #30060 change to keep quantity changes made while totals are pending.
