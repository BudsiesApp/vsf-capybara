# Tasks

Use the companion app's `gift-card-constructor` change for page behavior and [the theme spec](specs/petsies-memorial-gifts/spec.md) for presentation and copy.

## 1. Ask and save the answer

- [x] 1.1 Connect the `useConstructor` answer to the page selection model. Put one optional radio group styled like the amount buttons first in `ConstructorSelection`, above “Already have a budget in mind?”. Test its position, no default, visibility for every path including products without keepsakes, and answer retention across changes and Back/Edit.
- [x] 1.2 Send the answer through both submit actions independently of builder choices. Extend `cart-payload.spec.ts` to cover Yes without upgrades, No and skipped, including exact preset/custom amounts with no builder choices.

## 2. Offer keepsakes

- [x] 2.1 Append the companion catalog options to the existing list after Yes for calculated gifts. Update page fixtures and test a single list ending in Memory Pocket then Heartbeat Sound Insert on Forevers, and exactly Sneak Peek, Weighted Plush and Heartbeat Sound Insert on Huggables. Verify independent switches, combinations, selected count and per-plush set price.
- [x] 2.2 Clear only memorial preferences on No, including hidden ones. Test regular set on → Yes, expanded set on → individual removal and Yes → No → Yes. Assert the estimate, recap and submitted codes use active options once, with existing shipping and exact amount paths preserved.
- [x] 2.3 Translate the approved question, answers and the [two keepsake descriptions](specs/petsies-memorial-gifts/spec.md#scenario-read-the-keepsake-descriptions). Run `yarn update-i18n-files` from the app and check the rendered wording and the absence of an extra line or heading after Yes.

## 3. Order designs and inspect the page

- [x] 3.1 Derive the picker order independently of default selection and previews. Test an interleaved set on both product and amount paths, checking stable order and the selected ID through Edit, answer changes and submission.
- [x] 3.2 Compare `/giftcards/` in the development browser with the [storefront mockup](mockups/memorial-gift-card-page.html) at desktop and mobile widths. Check the first question, selected and focus styles, single list and prices, estimate/full-balance guidance, step 2 ordering and retained selection, and mobile action bar clearance.
