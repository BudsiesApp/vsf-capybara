# Proposal

## Why

Buyers need to understand, personalize and purchase a Design-a-Budsie Gift before Christmas. Magento already sells a virtual voucher, but the standard product layout cannot explain the experience, collect a first name for each child or preview the gift.

## What Changes

- Give `budsieDigitalGiftVoucher` its own desktop and mobile layout at `/p/budsieDigitalGiftVoucher/`, retaining the standard product page lifecycle.
- Explain how the child designs a Budsie and how the family follows its progress. Include artwork-based Budsie reviews and gift questions.
- Let buyers personalize one gift for up to five children, preview it, choose email delivery in the recipient's time zone and see one destination-dependent total throughout the page.
- Carry the gift through the regular cart and checkout. Show each gift's details separately and let the buyer remove the whole gift rather than change its quantity.

## Capabilities

### New Capabilities

- `design-a-budsie-gift`: The Budsies storefront purchase experience from the voucher product page through order placement.

### Modified Capabilities

None.

## Impact

The Budsies theme owns the product layout, copy, illustrations, personalization and cart and checkout presentation. It uses the existing Magento voucher catalog and purchase options, VSF cart, checkout and product reviews. No new route, public API, dependency, Magento change or change to other brands is needed. Navigation placements, listings, invitation emails, redemption, fulfillment and a post-Christmas redesign are outside this change.
