# Proposal

## Why

The shared gift card constructor now needs design thumbnails as soon as the buyer opens Personalize. Buyers can send a card to their own address, so grouping the recipient and the email together under “To” can misidentify who gets the email.

## What Changes

- Use the main Petsies theme as the foundation for both integrations. Keep existing store styles and configure the shared Personalize → Amount → Delivery flow. Show the picker on first render and reuse images across steps and the enlarged view.
- Keep the Budsies Creativity Kit below the entire form across all steps whenever it is in season. Petsies continues to omit the promotion.
- Adapt theme tests and translations for the Petsies memorial checkbox, the two ways to set the gift card amount, separate shipping and tax values, a rounding note and one expandable estimate. Keep the bottom bar within the constructor on desktop Amount and all mobile steps. Use full-screen dialogs on phones and tablets.
- Translate one full-size guide for “How to print your card” and `/giftcards/#printing`. Personalize and Amount always offer the link. Delivery offers it only below Your email for **Email it to me**. Preserve the ticket guide except for naming the high-resolution 4 × 6 PNG in both places and explaining that buyers print the card themselves at home or at a photo shop.
- Give the recipient name and email destination separate localized labels in cart details. Keep both stores' translation resources and existing page tests aligned with the shared constructor.
- Show Covers for calculated cards with or without shipping and tax. Omit the shipping phrase when excluded. Keep preset and custom amounts free of product details even though they now record the delivery choice.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `gift-card-design-images`: make designs usable on arrival without waiting for speculative downloads.

## Impact

Applies to the Petsies and Budsies branches of `vsf-capybara` paired with `vue-storefront` change `i-37510-gift-card-personalization`. The app owns the shared implementation and the `gift-card-constructor`, `gift-card-page-presentation`, `gift-card-preview-rendering` and `gift-card-cart-presentation` contracts. Magento's matching change preserves the choices. Keep brand artwork and marketing in the themes. Email behavior stays unchanged.
