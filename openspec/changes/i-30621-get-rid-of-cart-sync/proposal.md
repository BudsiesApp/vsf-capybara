# Proposal

## Why

Removing a row before Magento answers can announce a failed deletion as successful. A quantity timer owned by that row can also disappear on navigation.

## What Changes

- **BREAKING** Use the app's cart actions and shared update state on the cart page and product forms.
- Show pending quantities immediately, keep open rows current and report the outcome of each change.

## Capabilities

### New Capabilities

- `cart-change-feedback`: Control availability, quantity display, option edits and shopper feedback.

### Modified Capabilities

None.

## Impact

Ship the detailed cart, product forms, add button and extra-charge page with the matching Vue Storefront change `i-30621-get-rid-of-cart-sync`.
