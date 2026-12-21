# Tasks

## 1. Page integration

- [ ] 1.1 Pair this theme with the matching app branch. Start common changes in Petsies and carry them to Budsies. Update page fixtures and SSR tests for Personalize first, the immediately available design picker, initial card proportions, unknown value and clean hydration. Verify both routes use the same app form and supply their respective configuration, metadata and marketing slots.
- [ ] 1.2 Adapt the existing section and applicable kit or translation tests to the three steps. Check that only Budsies shows its in-season promotion on Personalize and only Petsies offers the initially unchecked memorial checkbox and its help text. Update any radio selectors and cover checking, clearing and returning to the picker.
- [ ] 1.3 Update the existing gift-card browser page model and product scenarios for names before Amount, explicit value selection, the buyer default, direct recipient selection and edits. Check existing callers of `fillFormData` and `chooseAmount` use the new order and the browser tests type-check.

## 2. Cart and language

- [ ] 2.1 Separate “For” and “Email to” in cart mode of `m-gift-card-details.vue`. Extend its tests for distinct labels using saved values, localized labels, wrapping, missing optional fields and unchanged compact checkout and physical-card behavior. Check the existing amount-only case omits Covers for a card without builder choices. Compare the component and test changes across branches to confirm they match.
- [ ] 2.2 Run `yarn update-i18n-files` in the app container with this theme and the shared constructor. Keep relevant keys and check the new step, preview, delivery and cart labels. Verify the product prompt without an extra budget heading, named upgrade guidance, separate shipping and tax labels and the rounding note outside the cost rows.
- [ ] 2.3 Translate “How to print your card” and the complete guide once. Check the single link on each step and `/giftcards/#printing` open the same full-size guide. On desktop and phone, switch Delivery both ways and verify the link appears only below Your email for buyer delivery or only among the card’s links for recipient delivery. Check the introduction and first photo-print step say “high-resolution 4 × 6 PNG”. Match the remaining wording and order to the ticket mockup. Verify the whole guide stays readable without a store setting.

## 3. Integration

- [ ] 3.1 Run this branch's gift-card page and detail tests with the matching app. Inspect image reuse, visible card size, template proportions, stacked tablet layout, one expandable Delivery estimate and separate cart labels with a long email. Check the bar appears on desktop Amount only and all mobile steps and stops before Reviews and FAQ. Stop at the cart.
