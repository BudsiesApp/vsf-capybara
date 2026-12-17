# Proposal

## Why

Buyers need to see that the Design-a-Budsie Gift pays for both a child's creative experience and a handmade Budsie, and what the gift costs. Buyers ready to order should reach personalization immediately, without scrolling through the Christmas story.

## What Changes

- Introduce the gift at `/design-a-budsie-gift/` with the Christmas headline, a browsable gallery, gift facts, the full US gift total and the base price per handmade Budsie. On mobile, give the gallery the full content width even when buyers need to scroll to the offer. Explain that the gift covers shipping and applicable sales tax on the finished Budsie for the recipient. The digital experience is included at no extra cost.
- Put the illustrated “How it works” story, video, reviews for Budsies made from drawings and expandable gift FAQ on the landing page. Repeat the price and personalization link at the end.
- Deliver the landing page and the purchase form together on desktop and mobile. Open `/p/budsieDigitalGiftVoucher/` directly at the form, retaining the standard product page lifecycle. Let buyers consult the story without losing work.
- Let buyers play the same video from the wrapped gift in the initial product page preview without leaving the form. Replace the wrapped gift with the live invitation as buyers personalize one gift for up to five children. Show the exact total for their destination and quantity before adding it to the cart.
- Offer only scheduled email delivery for new gifts: Christmas morning or a chosen date no earlier than December 25, 2026. The 7:00 AM send time must still be ahead in the recipient's time zone when adding the gift. Immediate delivery stays off until explicitly requested again.
- Carry the gift through the regular cart and checkout. Show each gift's details separately and let the buyer remove the whole gift rather than change its quantity.
- Show “Estimated Shipping & Handling” in the Budsies cart exactly when checkout requires shipping. This applies to every cart, including e-gift cards and mixed orders, so virtual purchases do not appear to carry extra shipping charges.

## Capabilities

### New Capabilities

- `design-a-budsie-gift`: The Budsies storefront experience from gift discovery and personalization through order placement.

### Modified Capabilities

None.

## Impact

The Budsies theme owns one new landing route, the voucher layout, campaign content and cart and checkout presentation. Both pages use the existing Magento catalog and VSF services. The delivery restriction applies only to the storefront form. Existing gifts keep their saved delivery details, and checkout does not recheck the 7:00 AM cutoff.

No new public API, dependency, Magento change or change to other brands is needed. Site navigation, promotional placements, new media, seasonal automation, saved drafts, changes to pricing rules, checkout processing, invitation delivery and the family's design, approval and tracking experience are outside this change.
