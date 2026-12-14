# Proposal

## Why

Buyers need to understand, personalize and purchase a Design-a-Budsie Gift before Christmas. Magento already sells a virtual voucher, but the standard product layout cannot explain the experience, collect a first name for each child or preview the gift.

## What Changes

- Give `budsieDigitalGiftVoucher` its own desktop and mobile layout at `/p/budsieDigitalGiftVoucher/`, retaining the standard product page lifecycle.
- Explain how the child designs a Budsie and how the family follows its progress. Include artwork-based Budsie reviews and gift questions.
- Let buyers personalize one gift for up to five children, preview it and see one destination-dependent total throughout the page.
- Offer only scheduled email delivery for new gifts: Christmas morning or a chosen date no earlier than December 25, 2026. The 7:00 AM send time must still be ahead in the recipient's time zone when adding the gift. Immediate delivery stays off until explicitly requested again.
- Carry the gift through the regular cart and checkout. Show each gift's details separately and let the buyer remove the whole gift rather than change its quantity.
- Show “Estimated Shipping & Handling” in the Budsies cart exactly when checkout requires shipping. This applies to every cart, including e-gift cards and mixed orders, so virtual purchases do not appear to carry extra shipping charges.

## Capabilities

### New Capabilities

- `design-a-budsie-gift`: The Budsies storefront purchase experience from the voucher product page through order placement.

### Modified Capabilities

None.

## Impact

The Budsies theme owns the product layout, copy, illustrations, personalization and cart and checkout presentation. It uses the existing Magento voucher catalog and purchase options, VSF cart, checkout and product reviews. The delivery restriction applies only to the storefront form. Existing gifts keep their saved delivery details, and checkout does not recheck the 7:00 AM cutoff. No new route, public API, dependency, Magento change or change to other brands is needed. Navigation placements, listings, invitation emails, redemption, fulfillment and a post-Christmas redesign are outside this change.
