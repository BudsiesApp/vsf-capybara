# Proposal

## Why

Someone buying a Petsies gift card after a pet loss may want help choosing keepsakes or a design. The buyer should be able to skip that question and still send the gift.

## What Changes

- Ask one optional Yes/No question in Build your gift, including for buyers choosing an amount.
- After Yes, offer the product's memorial upgrades individually and in “Add our most popular upgrades”. The buyer decides whether to add any cost.
- Show marked designs first after Yes and preserve the current design. Send each card's answer with the gift.

## Capabilities

### New Capabilities

- `petsies-memorial-gifts`: Question, answer transitions, upgrade controls, design picker and submission on the Petsies gift card page.

### Modified Capabilities

None.

## Impact

The Petsies constructor page, selection controls, composable, translations and page tests build on #37479. The companion storefront app supplies catalog and cart contracts; Magento owns design flags and staff display.
