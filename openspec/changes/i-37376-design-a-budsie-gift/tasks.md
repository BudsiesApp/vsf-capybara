# Tasks

## 1. Product page and campaign content

- [x] 1.1 Select the async gift layout by loaded SKU in `pages/Product.vue`, retain the product shell and stock checks and connect layout readiness to the existing tracker. Cover server rendering, ordinary product navigation and one page-ready signal per visit with focused tests.
- [x] 1.2 Build the Christmas introduction, four illustrated sections, personalization area and expandable FAQ with theme copy and replaceable artwork. Omit the separate promotion banner only for this product. Confirm the full page renders with the standard header and footer.
- [x] 1.3 Reuse the artwork-based Budsie product reviews widget. Verify that its target is the existing Budsie product, not the voucher or store-wide carousel.

## 2. Personalization, price and delivery

- [x] 2.1 Resolve option and choice IDs by SKU and compute one localized total from the product price, destination surcharge and quantity. Test changed IDs, labels and prices, all four destinations and a multi-child total.
- [x] 2.2 Build the shared form and live preview. Test quantity changes from one to five and back, required names, recipient email, message limits and line breaks, empty message removal, recipient instructions and the absence of a preview price or buyer email field.
- [x] 2.3 Bind the introduction, form, summary and mobile sticky action to the same total. Check that changing destination and quantity updates all four and shows the supplied import fees and VAT notice only outside the US.
- [x] 2.4 Add the three delivery choices, browser default and searchable IANA zones. Use `christmasDeliveryAvailable` for the selected zone at initialization, zone change and submission. With a controlled clock check both sides of 07:00 on December 25, a zone change across the cutoff and local today versus yesterday. Check that seasonal content stays visible.

## 3. Add to cart and review

- [x] 3.1 Connect both purchase actions to one validated submission and the regular cart. Test that invalid or unavailable gifts cannot be added, mobile validation targets the first problem, and only a successful add opens the cart.
- [x] 3.2 Test the submitted quantity and native option values for immediate, Christmas and custom-date gifts, including a reduction in quantity and removal of a prior schedule. Confirm that two distinct configurations remain distinct under cart comparison.
- [x] 3.3 Map voucher selections and catalog metadata to the existing `giftCardDetails` field through a theme adapter. Test restored items with the same SKU and different recipients, ordered names, destinations and delivery choices independently of the current form.
- [x] 3.4 Extend `m-gift-card-details` with child names and the Other International label in both modes. Reuse it in the detailed cart, checkout sidebar, desktop review and mobile review. Extend theme tests for the shared details, read-only quantity, line price, removal and unchanged ordinary products and gift cards.

## 4. Storefront integration

- [x] 4.1 Run `yarn update-i18n-files` in the UI container and inspect the theme translation diff for the campaign copy, notices, validation and summary labels. Run the affected theme tests and lint the changed sources.
- [x] 4.2 Before browser inspection, use the local Budsies storefront and API with the Budsies catalog (`default`, store 1) and the Magento voucher product. Confirm the API returns `budsieDigitalGiftVoucher` with its options; if the Budsies index needs refreshing, run `bin/magento vsbridge:reindex --store=default` in the Magento app container and check again.
- [x] 4.3 Inspect the standard voucher URL in a browser on desktop and mobile against the approved layouts. Check the initial and completed forms, sibling names, international notice, preview, scheduling controls, sticky action and cart and checkout summaries. Verify ordinary product navigation restores the standard layout without loading gift artwork on a fresh ordinary product visit.
- [x] 4.4 Repeat a configured gift once after cart reload. Check that the normal Magento rejection is visible and the synchronized cart retains only the original gift with unchanged quantity and options.
