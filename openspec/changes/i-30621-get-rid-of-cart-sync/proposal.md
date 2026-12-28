# Proposal

## Why

Removing a row before Magento answers can announce a failed deletion as successful. A quantity timer owned by that row can also disappear on navigation.

## What Changes

- **BREAKING** Use the app's cart actions and shared lock across rows, product forms and alteration forms.
- Show waiting quantities, adopt saved selections and give normal success feedback for recovered adds.

## Capabilities

### New Capabilities

- `cart-change-feedback`: Control availability, quantity display, option edits and shopper feedback.

### Modified Capabilities

None.

## Impact

Ship with Vue Storefront change `i-30621-get-rid-of-cart-sync`.
