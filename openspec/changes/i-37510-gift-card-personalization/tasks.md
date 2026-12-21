# Tasks

## 1. Page integration

- [x] 1.1 Pair this theme with the matching app branch. Start common changes in Petsies and carry them to Budsies. Update page fixtures and SSR tests for Personalize first, the immediately available design picker, initial card proportions, unknown value and clean hydration. Verify both routes use the same app form and supply their respective configuration, metadata and marketing slots.
- [x] 1.2 Adapt section and translation tests to the three steps. In Budsies `pages/gift-card-constructor/kit.spec.ts`, use the existing fake clock to verify one in-season promotion below the complete form and bar, before How it works, through Personalize, Amount, Delivery and edits. Retain the live image, `/gift-box/` link and out-of-season checks. Verify Petsies never shows the kit and alone offers the initially unchecked memorial checkbox and help text. Update radio selectors and cover checking, clearing and returning to the picker.
- [x] 1.3 Update the existing gift-card browser page model and product scenarios for names before Amount, explicit value selection, the buyer default, direct recipient selection and edits. Check existing callers of `fillFormData` and `chooseAmount` use the new order and the browser tests type-check.

## 2. Cart and language

- [x] 2.1 Separate “For” and “Email to” in cart mode of `m-gift-card-details.vue`. Extend its tests for distinct labels using saved values, localized labels, wrapping, missing optional fields and unchanged compact checkout and physical-card behavior. Check the existing amount-only case omits Covers for a card without builder choices. Compare the component and test changes across branches to confirm they match.
- [x] 2.2 Run `yarn update-i18n-files` in the app container with this theme and the shared constructor. Check the step, preview and cart labels, “Choose an amount to continue.”, the fixed delivery question and “Email it to {name}”. Verify “Gift card amount”, “Choose an amount”, “Or pick a product to estimate the total”, named upgrade guidance, separate shipping and tax labels and the rounding note outside the cost rows.
- [x] 2.3 Translate “How to print your card” and the complete guide once for Personalize, Amount, Delivery below Your email for Email it to me, and `/giftcards/#printing`. Recipient delivery has no guide link. Use the [shared introduction](design.md#decisions) ending “PNG to print at home or at a photo shop.” Keep “high-resolution 4 × 6 PNG” in the first photo-print step and preserve the rest of the ticket wording and order.

## 3. Integration

- [x] 3.1 Run this branch's gift-card page and cart detail tests with the matching app.

## 4. Amount headings, printing and mobile dialogs

- [x] 4.1 Refresh the Amount title, both headings and the guide introduction in 2.2–2.3 with the matching app. Verify that the real theme translations supply the exact wording and all guide keys resolve.
- [x] 4.2 Extend `gift-card-touch.spec.ts` to check that the enlarged card dialog and guide fill the phone screen without outer gaps. Retain the swipe checks and verify both dialogs can be closed. Carry the common test from Petsies to Budsies unchanged and rerun 3.1.
