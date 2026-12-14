# Tasks

## 1. Product page and campaign content

- [ ] 1.1 Select the async gift layout by loaded SKU in `pages/Product.vue`, retain the product shell and stock checks and connect layout readiness to the existing tracker. Cover server rendering, ordinary product navigation and one page-ready signal per visit with focused tests.
- [ ] 1.2 Build the Christmas introduction, four illustrated sections, personalization area and expandable FAQ with theme copy and replaceable artwork. Omit the separate promotion banner only for this product. Confirm the full page renders with the standard header and footer.
- [ ] 1.3 Reuse the artwork-based Budsie product reviews widget. Verify that its target is the existing Budsie product, not the voucher or store-wide carousel.

## 2. Personalization, price and delivery

- [ ] 2.1 Resolve option and choice IDs by SKU and compute one localized total from the product price, destination surcharge and quantity. Test changed IDs, labels and prices, all four destinations and a multi-child total.
- [ ] 2.2 Build the shared form and live preview. Test quantity changes from one to five and back, required names, recipient email, message limits and line breaks, empty message removal, recipient instructions and the absence of a preview price or buyer email field.
- [ ] 2.3 Bind the introduction, form, summary and mobile sticky action to the same total. Check that changing destination and quantity updates all four and shows the supplied import fees and VAT notice only outside the US.
- [ ] 2.4 Add the three delivery choices, browser default and searchable IANA zones. Use a controlled clock to test either side of 07:00 on December 25, a zone change across the cutoff, local today versus yesterday and a page left open through the cutoff. Check that seasonal content stays visible.

## 3. Add to cart and review

- [ ] 3.1 Connect both purchase actions to one validated submission and the regular cart. Test that invalid or unavailable gifts cannot be added, mobile validation targets the first problem, and only a successful add opens the cart.
- [ ] 3.2 Test the submitted quantity and native option values for immediate, Christmas and custom-date gifts, including a reduction in quantity and removal of a prior schedule. Confirm that two distinct configurations remain distinct under cart comparison and an identical repeat cannot increase quantity.
- [ ] 3.3 Derive voucher details from saved line options using the catalog mapping. Test restored items with the same SKU and different recipients, ordered names, destinations and delivery choices independently of the current form.
- [ ] 3.4 Render those details in the detailed cart, checkout sidebar, desktop review and mobile review. Extend theme tests to check the quantity and line price, read-only voucher controls, removal and the existing behavior for ordinary products and gift cards.

## 4. Storefront integration

- [ ] 4.1 Run `yarn update-i18n-files` in the UI container and inspect the theme translation diff for the campaign copy, notices, validation and summary labels. Run the affected theme tests and lint the changed sources.
- [ ] 4.2 Inspect the standard voucher URL in a browser on desktop and mobile against the approved layouts. Check the initial and completed forms, sibling names, international notice, preview, scheduling controls, sticky action and cart and checkout summaries. Verify ordinary product navigation restores the standard layout without loading gift artwork on a fresh ordinary product visit.
