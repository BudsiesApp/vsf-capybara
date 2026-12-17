# Proposal

## Why

Someone buying a Petsies gift card after a pet loss may want help choosing keepsakes or a design. The buyer should be able to skip that question and still send the gift.

## What Changes

- Ask one optional Yes/No question first, above “Already have a budget in mind?”, for every amount and product path.
- After Yes, append eligible keepsakes to the existing upgrade list, switched off. Include them in “Add our most popular upgrades” without adding a separate introduction or changing the estimate just for answering.
- Show marked designs first after Yes. Update both previews to the first design in the current order until the buyer picks one, including the one already shown. Send the selected design and the answer with the gift.

## Capabilities

### New Capabilities

- `petsies-memorial-gifts`: Accessible answer chips and keepsake row presentation. The companion app's `gift-card-constructor` defines page behavior, including the answer, eligibility, design order and submission.

### Modified Capabilities

None.

## Impact

The Petsies constructor page, selection controls, composable, translations and page tests build on #37479. The companion storefront app supplies catalog and cart contracts; Magento owns design flags and staff display.
