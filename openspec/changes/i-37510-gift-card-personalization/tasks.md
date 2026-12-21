# Tasks

## 1. Page integration

- [ ] 1.1 Pair this theme with the matching app branch. Start common changes in Petsies and carry them to Budsies. Update page fixtures and SSR tests for Personalize first, the immediately available design picker, initial card proportions, unknown value and clean hydration. Verify both routes use the same app form and supply their respective configuration, metadata and marketing slots.
- [ ] 1.2 Adapt the existing section and applicable kit or translation tests to the three steps. Check that only Budsies shows its in-season promotion on Personalize and only Petsies offers the initially unchecked memorial checkbox and its help text. Update any radio selectors and cover checking, clearing and returning to the picker.
- [ ] 1.3 Update the existing gift-card browser page model and product scenarios for names before Amount, explicit value selection, the buyer default, direct recipient selection and edits. Check existing callers of `fillFormData` and `chooseAmount` use the new order and the browser tests type-check.

## 2. Cart and language

- [ ] 2.1 Separate “For” and “Email to” in cart mode of `m-gift-card-details.vue`. Extend its tests for distinct labels using saved values, localized labels, wrapping, missing optional fields and unchanged compact checkout and physical-card behavior. Check the existing amount-only case omits Covers for a card without builder choices. Compare the component and test changes across branches to confirm they match.
- [ ] 2.2 Run `yarn update-i18n-files` in the app container with this theme and the shared constructor. Keep relevant keys and check the new step, preview, delivery and cart labels. Verify the product prompt without an extra budget heading, named upgrade guidance and separate shipping and tax labels.
- [ ] 2.3 Translate both sections of the shared printing guide. With current settings, verify Personalize, the link below Your email for buyer delivery and `/giftcards/#printing` offer home printing from the gift card email without naming a file type. Check that enabling `giftCardPrinting.photoShop` adds the shop instructions and links while keeping home guidance visible.

## 3. Integration

- [ ] 3.1 Run this branch's gift-card page and detail tests with the matching app. Inspect the rendered theme on mobile and desktop: check image reuse, preview sizes and proportions, fixed bar clearance, one expandable Delivery estimate and separate cart labels with a long email. Keep existing controls, fonts and colors where differences are minor. Stop at the cart.
