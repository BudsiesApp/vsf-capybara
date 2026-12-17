# Tasks

## 1. Ask and save the answer

- [ ] 1.1 Connect the `useConstructor` answer to the page selection model and `ConstructorSelection`. Add the labeled optional radios and Yes copy outside product-only conditions. Extend selection tests for no default, preset and custom amounts, switching paths and Back/Edit retention.
- [ ] 1.2 Send the answer through both submit actions independently of builder choices. Extend `cart-payload.spec.ts` to cover Yes without upgrades, No and skipped, including exact preset/custom amounts with no builder choices.

## 2. Offer keepsakes

- [ ] 2.1 Use the companion catalog options for Yes on calculated gifts and add translated descriptions. Update page fixtures and verify the options per product, individual switches, selected count and per-plush set price in the selection and valuation tests.
- [ ] 2.2 Clear only memorial preferences on No, including hidden ones. Test regular set on → Yes, expanded set on → individual removal and Yes → No → Yes. Assert the estimate, recap and submitted codes use active options once, with existing shipping and exact amount paths preserved.
- [ ] 2.3 Extract translations with `yarn update-i18n-files` from the app. Check the relevant locale changes and verify the rendered question and hint match the approved wording.

## 3. Order designs and inspect the page

- [ ] 3.1 Derive the picker order independently of default selection and previews. Test an interleaved set on both product and amount paths, checking stable order and the selected ID through Edit, answer changes and submission.
- [ ] 3.2 Inspect `/giftcards/` in the development browser at desktop and mobile widths. Check radio placement and keyboard focus, the expanded upgrade panel and prices, estimate/full-balance guidance, no empty upgrade panel, design selection and mobile action bar clearance.
