# Proposal

## Why

The cart page currently hides an item before Magento confirms removal and can discard a quantity change on navigation. Several product forms also add a prefix to an API error, so the shopper can see two messages for one failure.

## What Changes

- Show a waiting quantity only in its selector. Flush on navigation and wait for outstanding writes on Edit and checkout.
- Keep lines visible and controls disabled while requests run. Announce removal and move focus only after confirmation.
- Use the same confirmation for first and repeat button adds, without repeating a visible message. Show cart errors in the existing notification area and keep failed forms open.
- For any add without a usable answer, wait for the app's one recovery pull. Show the missing-cart error if the cart was replaced.
- **BREAKING** Replace the theme's optimistic quantity mutation and `cart/sync` calls with the app's direct cart actions.

## Capabilities

### New Capabilities

- `cart-change-feedback`: Add verification, quantities, navigation, removal, option changes and errors.

### Modified Capabilities

None.

## Impact

The detailed cart, product forms, add button, cart recovery and readiness tests depend on the Vue Storefront app change `i-30621-get-rid-of-cart-sync`. Both changes ship together. The existing layout, checkout route and express wallet components stay in place.
