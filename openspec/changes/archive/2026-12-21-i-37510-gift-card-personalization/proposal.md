# Proposal

## Why

Education displays Budsies carts. A saved product estimate can now exclude shipping and tax while retaining a country. Education currently labels every such gift as covering shipping.

## What Changes

- Omit the shipping phrase and its separator from Covers in cart and checkout when the estimate excluded shipping and tax. Preserve existing behavior for included estimates and older cards.

## Capabilities

### New Capabilities

- `education-gift-card-coverage`: show a restored Budsies card's coverage consistently on Education.

### Modified Capabilities

None.

## Impact

Only the Education gift card details component and its focused test change. Release the Education theme with the matching shared app. No constructor, label or translation changes.
