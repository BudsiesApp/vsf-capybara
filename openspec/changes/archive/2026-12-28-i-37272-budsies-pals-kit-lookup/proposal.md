# Proposal

## Why

When the Budsies Pals Kit product search fails in the browser, the order form can stay on its placeholder indefinitely.

## What Changes

- Show the existing error page for a failed kit lookup while the customer is still visiting the kit.
- Keep successful loads, genuine misses and server rendering on their existing paths.

## Capabilities

### New Capabilities

- `budsies-pals-kit-loading`: Browser lookup outcomes for the kit and its hospital choices.

### Modified Capabilities

None.

## Impact

Only the Budsies theme's `pages/BudsiesPalsKitProduct.vue` and its tests change. The existing product store and error route supply the required behavior.
