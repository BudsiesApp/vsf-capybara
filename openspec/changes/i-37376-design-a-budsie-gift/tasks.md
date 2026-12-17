# Tasks

## 1. Product page and campaign content

- [x] 1.1 Select the async gift layout by loaded SKU in `pages/Product.vue`, retain the product shell and stock checks and connect layout readiness to the existing tracker. Cover server rendering, ordinary product navigation and one page-ready signal per visit with focused tests.
- [x] 1.2 Build the Christmas story, four illustrated sections, personalization area and expandable FAQ with theme copy and replaceable artwork. Omit the separate promotion banner only for the voucher product. Confirm the standard header and footer render.
- [x] 1.3 Reuse the artwork-based Budsie product reviews widget. Verify that its target is the existing Budsie product, not the voucher or store-wide carousel.

## 2. Personalization, price and delivery

- [x] 2.1 Resolve option and choice IDs by SKU and compute one localized total from the product price, destination surcharge and quantity. Test changed IDs, labels and prices, all four destinations and a multi-child total.
- [x] 2.2 Build the shared form and live preview. Test quantity changes from one to five and back, required names, recipient email, message limits and line breaks, empty message removal, recipient instructions and the absence of a preview price or buyer email field.
- [x] 2.3 Bind the summary and mobile sticky action to the same total. Check that changing destination and quantity updates both and shows the supplied import fees and VAT notice only outside the US.
- [x] 2.4 Limit the voucher form to Christmas morning and “Pick another date”. Keep the browser default and searchable named zones. Update `DesignABudsieGift.spec.ts` to check the absence of immediate delivery, the Christmas default, the empty required date after the cutoff and choice-specific form text.
- [x] 2.5 Drive the preset, picker minimum, instructions and validation from the first eligible 07:00 in the recipient's zone, no earlier than December 25, 2026. With a controlled clock test a pre-Christmas date, 06:59 versus 07:00 on December 25 and a later day, and a zone change across the cutoff. Check that expired preset and custom selections mark the delivery field, request a later date and cannot enter the cart on submission.

## 3. Add to cart and review

- [x] 3.1 Connect both purchase actions to one validated submission and the regular cart. Test that invalid or unavailable gifts cannot be added, mobile validation targets the first problem, and only a successful add opens the cart.
- [x] 3.2 Narrow the form and option builder to scheduled delivery. Test both choices for the scheduled option ID, date and named zone, retaining quantity reduction and distinct-line coverage. Replace the immediate submission fixture with a previously saved immediate line and check that cart and checkout still display “Right after checkout”.
- [x] 3.3 Map voucher selections and catalog metadata to the existing `giftCardDetails` field through a theme adapter. Test restored items with the same SKU and different recipients, ordered names, destinations and delivery choices independently of the current form.
- [x] 3.4 Extend `m-gift-card-details` with child names and the Other International label in both modes. Reuse it in the detailed cart, checkout sidebar, desktop review and mobile review. Extend theme tests for the shared details, read-only quantity, line price, removal and unchanged ordinary products and gift cards.
- [x] 3.5 In `pages/DetailedCart.vue`, use a nonempty cart and checkout's `cart/isVirtualCart` getter instead of the voucher SKU to determine estimate visibility and render readiness. Extend `DetailedCart.story-readiness.spec.ts` to verify both outcomes for empty, voucher-only, e-gift-card-only, combined virtual, physical-only and mixed carts, including adding and removing the last physical item.

## 4. Storefront integration

- [x] 4.1 Run `yarn update-i18n-files` in the UI container and inspect the theme translation diff for the campaign copy, notices, validation and summary labels. Run the affected theme tests and lint the changed sources.
- [x] 4.2 Before browser inspection, use the local Budsies storefront and API with the Budsies catalog (`default`, store 1) and the Magento voucher product. Confirm the API returns `budsieDigitalGiftVoucher` with its options; if the Budsies index needs refreshing, run `bin/magento vsbridge:reindex --store=default` in the Magento app container and check again.
- [x] 4.3 Inspect the standard voucher URL in a browser on desktop and mobile against the approved layouts. Check the initial and completed forms, sibling names, international notice, preview, scheduling controls, sticky action and cart and checkout summaries. Verify ordinary product navigation restores the standard layout without loading gift artwork on a fresh ordinary product visit.
- [x] 4.4 Repeat a configured gift once after cart reload. Check that the normal Magento rejection is visible and the synchronized cart retains only the original gift with unchanged quantity and options.
- [x] 4.5 Refresh the theme translations for the revised form and date errors, lint changed files and run the affected tests. Inspect the desktop and mobile form in the local Budsies storefront: check both scheduling choices, the earliest selectable date, feedback for an invalid date through both Add to Cart actions and the scheduled gift summary.
- [x] 4.6 Inspect the Budsies cart in a browser with an e-gift card, then add and remove a physical item. Confirm the estimate appears exactly when checkout offers Shipping and disappears when the cart returns to virtual-only.

## 5. Landing page and shared pricing

- [x] 5.1 Extract voucher unit price, total and active-currency formatting from `use-gift.ts`. Use the same destination choices for the minimum and the form. Extend the existing price fixture to check the $140 special price gives a $168 minimum, $176 US default and $406 two-UK total; change the cheapest option and verify both calculations follow the catalog.
- [x] 5.2 Register the lazy `/design-a-budsie-gift/` page with its own title. Load both SKUs through `asyncData` and pass the production estimate into `GiftQuestions` instead of fetching there. Verify the server-rendered price and client navigation without setting a current product or firing product view events.
- [x] 5.3 Build the [desktop offer](mockups/gift.html#landing) and [mobile stack](mockups/gift.html#mobile) with the Christmas headline, five `MZoomGallery` images, three prepaid gift facts and grouped price, action and rating. Keep the headline above the gallery on mobile. Check “Personalize Your Gift” links to `/p/budsieDigitalGiftVoucher/` and the offer has no purchase controls.
- [x] 5.4 Move the four illustrated sections and video under `#how-it-works`, the reviews and expandable FAQ onto the landing page. Use product `11` for the rating below the first link and reviews after the story. Link the drawing-based Budsie attribution to `#reviews`. Check section order, widget targets and approval-to-shipping answers with and without a catalog estimate. Move the Christmas story, video URL and illustration sizing coverage to the landing page where applicable.
- [x] 5.5 Reuse the centered price block and “Personalize Your Gift” after the FAQ. Keep the smaller “From” and bold amount on one line, with the destination and shipping and tax explanation immediately underneath. Check both offers show the same catalog price and lead to the same product URL.

## 6. Form-first product page

- [x] 6.1 Remove the story wrapper, slot, reviews, FAQ, return anchor and campaign-only styles and imports from the product layout. Match the [desktop](mockups/gift.html#product) and [mobile](mockups/gift.html#mobile-product) compact centered title, delivery-aware introduction and clearly marked new-tab “See how it works” link. In `DesignABudsieGift.spec.ts`, verify the destination and target, first form controls and absence of promotional sections, retaining the scheduling and preview checks.
- [x] 6.2 Keep the preview and summary beside the fields on desktop and below them on mobile. Show the selected destination's “Price per Budsie” row above “Gift total”. Check quantity and destination changes against the summary and sticky total, the non-US notice, email timing and later shipping instructions. Retain the single submission path and existing stock, validation and cart behavior.
- [x] 6.3 In the UI container, run `yarn update-i18n-files` and inspect the translation diff for both pages. Lint changed sources and run the affected landing, product, readiness and voucher tests.

## 7. Desktop and mobile browser inspection

- [x] 7.1 Inspect the local landing page against the [mockup](mockups/gift.html#landing), with the approved first-offer spacing correction: facts-to-offer / within-offer gaps are 32 / 20 px on desktop and 24 / 16 px on mobile. Check both centered price lines, explanation placement and the minimum against one Budsie at the least expensive destination. Browse the gallery, play the video, follow the reviews link, expand the FAQ and follow both personalization links.
- [x] 7.2 Open the product URL directly and check that personalization starts immediately. Partly fill the form, open “See how it works”, verify the heading is visible below the site header and return to the original tab. Confirm the entries, preview and total remain intact. Inspect the price breakdown, international notice, scheduling controls and both Add to Cart actions at their intended widths.

## 8. Full-width mobile gallery and playable gift preview

- [x] 8.1 Remove the mobile 240 px cap and centering override from `DesignABudsieGiftLanding.vue`. In a mobile browser check that the gallery fills the content column, thumbnails remain below it and the facts lead into the grouped price, explanation and action even when scrolling is needed. Confirm the desktop gallery still occupies the left column.
- [x] 8.2 Replace the unpersonalized image in `GiftPreview.vue` with `GiftVideo`. In `DesignABudsieGift.spec.ts`, replace the blanket no-video assertion with coverage for the wrapped gift's non-submit control, the same video as the landing story, and the switch to a live invitation and back. Keep the separate new-tab story link checks. Run the affected tests and lint the changed sources in the UI container.
- [x] 8.3 On desktop and mobile, enter a recipient and change the destination, then activate the wrapped gift, including by keyboard on desktop. Check playback in the dialog and confirm closing it stops playback without navigation, validation, cart changes or lost form values. Enter a child's name and verify the live preview replaces the video trigger.
