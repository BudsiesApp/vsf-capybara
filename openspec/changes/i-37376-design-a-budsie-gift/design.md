# Design

## Context

See the [proposal](proposal.md) and [gift experience](specs/design-a-budsie-gift/spec.md). The Budsies theme owns both routes and their content. The VSF app provides the product, cart, currency and checkout contracts. Magento's `gift-voucher-purchase` capability supplies a virtual product with native custom options, locks configured lines and preserves the catalog SKU on the order. The existing gift card constructor sells a different product with a different payload.

The [landing page](mockups/gift.html#landing), [mobile landing page](mockups/gift.html#mobile), [product page](mockups/gift.html#product) and [mobile product page](mockups/gift.html#mobile-product) illustrate the layout. The full-width mobile gallery and playable wrapped gift described below supersede the compact gallery and static preview in these mockups. Their prices and production estimate are catalog examples. Use the storefront's live values, review widgets, video and purchase controls.

## Goals / Non-Goals

**Goals:** Reuse the Budsies Services gallery and existing campaign components, share one pricing calculation across both routes and keep gift details local to one form until submission. Align the cart's shipping estimate with checkout for every Budsies cart.

**Non-Goals:** A layout registry, a separate gift store or checkout, changes to shared cart identity, a new CMS content model or a draft persistence mechanism.

## Decisions

### Give the offer a public theme route

Register `/design-a-budsie-gift/` next to `/giftcards/` in `router/index.js` as a lazy page with its own title and the default shell. The offer needs live voucher options, a production estimate and existing Vue components. A theme page can compose these directly without creating CMS blocks, copying the Budsies Services page or changing the app router. Keep both routes in this theme change.

Use the page's `asyncData` for server rendering and client navigation. Move the SKU lookup out of `GiftQuestions.vue` and dispatch one `product/findProducts` query for `VOUCHER_SKU` and `giftVoucherBudsie_bundle` (size two, no grouped-product prefetch). Read the results from `product/getProductBySkuDictionary`. The voucher supplies the price and destination options. Pass the gift Budsie’s positive `turnaround_time` to the FAQ as weeks rounded up from days; keep the answer without a duration when unavailable. The FAQ no longer fetches on mount. Render prices from loaded data only. Emit the usual `emitPageRenderedEvent` on mount as in `GiftCardConstructor.vue`; leave current product selection, stock checks and product view events to `Product.vue`.

### Use the existing gallery and move the campaign components

`/budsies-services/` renders `MZoomGallery` through its slider. Pass the theme's own `ZoomGalleryAsset` entries directly to that gallery with horizontal thumbnails, local image paths for `thumb`, `stage` and `big`, and translated alt text. Use `hug.jpg` (the original drawing and its finished Budsie), `creator.png`, `reveal.png`, `workshop.png` and `artist.png` in that order. The existing video and illustrations give a closer look without another set of sections.

Put the product name in a standalone green Christmas header with lights, gift, tree and snowflakes. The header is 144 px on desktop and 88 px on mobile, with 32 px and 20 px of white space below respectively. Use a responsive grid on white: on desktop the gallery spans the left column beside the Christmas headline, three prepaid gift facts and purchase group. Below 768 px, center the headline above the full-width gallery, then stack the facts and purchase group. The action can fall below the first screen. Keep the horizontal thumbnails under the image.

Use local gaps rather than adding margins from adjacent components: on desktop, 12 px between facts, 32 px between facts and the first offer, 20 px between the price block, action and rating, and 64 px before “How it works”. On mobile use 8, 24, 16 and 40 px respectively. Apply the same 20 px desktop / 16 px mobile internal gap to both offers. Treat the gallery image and thumbnail strip as one group.

Use the same centered price block above both full-width personalization links. Label the bold total “total for US delivery” and show the handmade Budsie base price underneath. Explain that the buyer covers shipping and applicable sales tax on the finished Budsie for the recipient. The digital invitation and Character Creator are included at no extra cost. Direct international buyers to personalization. The price and its explanation count as one item when spacing the link and rating.

Move the Christmas headline and gift facts out of the `GiftStory.vue` wrapper into the offer. Drop the form slot. Keep `GiftStory` for the four illustrated sections and `GiftVideo` with its existing asset URL resolver. Give the story heading a stable `how-it-works` target in the server HTML, allowing for the site header. Keep the Christmas example while clarifying that the buyer schedules the email and production follows approval.

Reuse `components/storyblok/ProductReviews.vue` twice with artwork-based Budsie ID `11` (`CustomBudsie1_bundle`): `ProductReviewsWidget.PRODUCT_DETAIL_RATING` below the first action and `PRODUCT_REVIEWS` after the story. Link “Reviews for Budsies made from drawings” beside the rating to the matching `#reviews` heading. The old static score and the gift card page's store-wide carousel cannot provide this attribution. Follow the reviews with `GiftQuestions` and the closing price and action. Both actions link to the localized `virtual-product` route with `parentSku: VOUCHER_SKU` instead of `#personalize`.

### Keep the standard product lifecycle

In `pages/Product.vue`, branch on the loaded SKU after `ProductStructuredData`. Replace the details, description and related products together for this SKU. Load the gift form asynchronously, independently of the landing page. Pass the loaded product and stock through; apply the same loading, availability and managed-stock constraints as `m-product-add-to-cart.vue` to both actions. A separate purchase route would duplicate server rendering, visibility checks, metadata, canonical URL and navigation handling.

Import the gift layout's SCSS from its scoped style block. Referencing the SCSS file directly with a `src` attribute omits the styles when this async layout loads during client-side navigation.

Keep `useStoryblokReadinessTracker` as the sole page-ready emitter. For the voucher, substitute a gift layout readiness key for the absent description dependency. Signal that key from the mounted layout via `onStoryRendered`. Empty dependencies could fire before the async component loads. The tracker resets on SKU changes; form changes and external review rendering are not new page visits.

`layouts/Default.vue` already renders the promotion banner separately from navigation and the header. Omit that banner for this product using a local condition on the standard product route and voucher SKU. Keep the rest of the shell and other routes intact. No promotion configuration is needed.

### Keep the form mounted while the buyer reads the story

Start `DesignABudsieGift.vue` with a compact centered “Personalize Your Design-a-Budsie Gift” H1, the delivery-aware introduction and “See how it works” directly above the quantity and name fields. Keep the preview and summary in a right column on desktop and below the fields on mobile. Itemize the gift before the larger “Gift total”.

Use a normal localized link to `/design-a-budsie-gift/#how-it-works` with `target="_blank"`, `rel="noopener"` and a visible new-tab cue. The router already scrolls to hash targets. The original tab keeps `useGift` and its reactive fields alive, including partial input. Same-tab navigation would unmount the form and require retaining children's names and recipient details elsewhere.

Move campaign-only imports and styles to the landing page. Keep copy, including the import fees and VAT notice, in theme translations and illustrations in theme assets. Render illustrations with `BaseImage` and an explicit aspect ratio to reserve space before loading. Keep the purchase controls, `GiftPreview` and the sticky bar on the product page only.

In `GiftPreview.vue`, render `GiftVideo` in place of the static `reveal.png` when `!personalized`. Its existing “Watch video” button wraps the same image, supports keyboard activation and uses `type="button"` inside the form. Reuse its resolved video URL, native dialog and stop-on-close behavior rather than adding another player or navigating away. Keep the recipient line independent. A child's name, sender or message switches to the existing letter branch, so no separate video control remains beside the personalized invitation.

Share one Vue 2.7 composable across the responsive sections. Start with one Budsie and the US destination. Derive the active names, preview, instructions and summary from its fields. Render entered text as text, retaining message line breaks. Use the existing quantity selector, Storefront UI inputs, radios, buttons and headings, and `m-multiselect.vue` for the destination and time zone. The zone field accepts free text because browsers omit valid IANA aliases from their list. Take colors and control styles from the gift card constructor's shared `_form.scss`, so both gift pages change together. Use one vee-validate v3 form and submit handler, with field-level feedback and a focus target for the first invalid control. Count characters consistently with Magento's 100-character single-line and 240-character message limits; never silently truncate. The numbered names are optional in catalog metadata but required up to the selected quantity.

### Resolve prices and purchase options from the same product

Extract the calculation in `use-gift.ts` into shared theme pricing logic, independent of form state. Read the voucher's base-currency price from `PRODUCT_PRICE_DICTIONARY` by product ID and apply `PriceHelper.getFinalPrice`. Add the numeric fixed surcharge from `gift-voucher-destination` to get the complete unit price. Multiply by quantity before applying the active exchange rate and formatting to two decimals. Calculate totals from unrounded amounts, never from a formatted unit price.

Use the same breakdown for both landing offers and the personalization summary. The landing page uses one gift and the form’s default US destination. For the summary, use the Magento GiftVoucher pricing schedule ($15.95 US or $27.95 international shipping per gift). Keep those display rates in sync with the schedule. Subtract the converted, rounded Budsie and shipping subtotals from the converted total to show tax coverage and rounding. Other International has no tax allowance, so label the remainder rounding only. Actual tax depends on the address supplied later. The summary and sticky action share one exact total. No duplicate price appears beneath the quantity selector. The cart and checkout use their existing server line totals, including any discounts. The theme never supplies a price override.

Match `custom_options` and their `values` by SKU, not editable titles, positions or database IDs. Resolve `option_id` and the selected `option_type_id` at runtime. The following suffixes all use the `gift-voucher-` prefix:

| Option | Value |
| --- | --- |
| `child-name-1` through `child-name-5` | First names in order, only through `qty` |
| `destination` | `us`, `gb`, `au` or `other` choice ID |
| `recipient-name`, `recipient-email`, `sender-name` | Parent or guardian's name and email, and buyer's name |
| `message` | Optional message if supplied |
| `delivery-mode` | `scheduled` choice ID for every new gift |
| `delivery-date`, `timezone` | Required for both choices: `2026-12-25` for the Christmas preset or the selected `YYYY-MM-DD`, plus the recipient's IANA identifier |

### Evaluate dates in one recipient zone

Restrict new purchases in the Budsies voucher form only. In `helpers/gift-voucher.ts`, narrow `GiftForm.delivery` to `christmas` and `date` and always build the three scheduled options above. Remove the immediate radio and its instructions in `pages/DesignABudsieGift.vue`. Both choices need the existing searchable zone field. Preserve browser detection after mount, named-zone validation (including aliases and UTC) and rejection of numeric offsets.

In `pages/design-a-budsie-gift/use-gift.ts`, derive one minimum date per `updateSchedule` call from the same instant and recipient zone. Use `constructorToday` for the local calendar day and `Intl.DateTimeFormat` with a 00–23 hour cycle for the local hour. Before 07:00 use that day; at or after 07:00 advance one calendar day. Take the later of that result and `christmasDate` (`2026-12-25`). Advance the calendar date, not the instant by 24 hours, and keep the submitted day as a date string.

Use the minimum for the date input, validation alongside `validConstructorDate`, and delivery instructions. The preset is available exactly when the minimum is `christmasDate`. This replaces the Christmas-only check: the same cutoff now applies every day and to both choices. Refresh on mount, date or zone edits and both submit paths through the existing shared handler. Do not rely on the browser's date picker to reject typed or stale values.

Default to Christmas morning while available. Otherwise, on load or when replacing an expired preset, select “Pick another date” and clear the date, including any previously hidden selection. Keep a buyer's explicit custom date when still valid. If a zone change or submission invalidates a selected send time, mark the date field, ask for a later date and stop submission. Use the existing invalid-field focus behavior for both purchase actions. Only the form subheading and recipient instructions follow the selected choice. The landing page keeps its Christmas headline and story independently of the cutoff.

Restoring immediate delivery requires a separate storefront change and release when requested. There is no date-based switch or configuration setting to restore it.

### Use the normal cart with a fresh option list per submission

Build a new product copy with `qty` and `product_option.extension_attributes.custom_options` entries (`option_id`, `option_value`), using string values and consistent option order. This is the native shape produced by `product/setCustomOptions` without writing personal data into the shared current product or carrying removed fields into the next gift. Wait for pending cart synchronization, dispatch `cart/addItem` once and handle stock notifications and server rejections as in `use-constructor.ts`. On success, wait for refreshed totals before navigating to `detailed-cart`.

`prepareProductsToAdd`, `productChecksum` and `productsEquals` already distinguish custom options. Keep a single submission in flight and rely on Magento to reject duplicates. A checksum match attempts a quantity update; a different option order after restoration can instead trigger a new add. `processUpdateServerItemResponse` restores the quantity or removes the rejected new line respectively. Let normal cart handling show Magento's error in either case. A separate checksum pre-check would miss reordered options.

### Read each summary from its own cart item

Use a theme adapter at the existing `getCartItemGiftCardDetails` call sites in `cart-line-item.vue`, `o-cart-items-table.vue` and `o-confirm-order.vue`. Delegate non-vouchers to that helper. For a voucher, join the line's saved `product_option.extension_attributes.custom_options` to its refreshed catalog `custom_options` by ID, using the SKU mapping in reverse. Read neither translated totals labels nor the current form.

Reuse `OrderContentItem.giftCardDetails` and `m-gift-card-details.vue` in cart and checkout modes. Extend `GiftCardDetails` locally in the theme with optional ordered child names. The app helper models Amasty cards and receives only `product_option`; changing that shared contract for one brand would require a second repository and still need the voucher's catalog metadata. The existing component already handles recipient, sender, message, delivery wording, `formatGiftCardDay` and `formatGiftCardZone`.

- Keep the existing read path for saved gifts: an immediate gift without a date still displays “Right after checkout”. For scheduled gifts keep the saved calendar day and zone, using `christmas` for December 25 and `scheduled` otherwise. Both modes show child names when present. Do not apply the new form minimum when reading a cart item.
- Map coverage to `budsie`, the line quantity, no upgrades and the selected country code. Use `US`, `GB` and `AU` with the existing country helper. Translate `Other International` directly for `other` because it has no country code.
- In `pages/DetailedCart/cart-line-item.vue`, omit generic option disclosure and the quantity selector for vouchers. Keep the normal quantity, line price and Remove action. The existing sidebar, desktop review and mobile review already render the shared details.

### Use checkout's shipping decision for the cart estimate

`pages/Checkout.vue` omits Shipping when `cart/isVirtualCart` is true. In `pages/DetailedCart.vue`, replace the voucher SKU comparison with `totalItems.value > 0 && !store.getters['cart/isVirtualCart']` in the existing `showShippingEstimate` computation. The getter is false for an empty cart, so the count matters even though the template already hides the empty cart's sidebar. A SKU comparison would incorrectly show the estimate for an e-gift card.

Keep that single reactive condition for both the block and the `blocks/cart_shipping_handling` readiness dependency. The existing tracker handles the dependency appearing or disappearing as the cart changes. This only controls the estimate's visibility and readiness; checkout steps, rates and totals keep their existing behavior.

## Risks / Trade-offs

- **Campaign wording and artwork can change** → Theme changes require a storefront release. Keep the existing import fees and VAT notice and reuse the supplied assets.
- **Returning to the form means switching tabs** → Identify the new tab at the link. The original tab holds the work; opening a new form from the landing page, refreshing or closing the original tab does not restore a draft.
- **The email time is a campaign assumption** → Both choices use 07:00 in the recipient's zone to match the voucher invitation schedule. A schedule change requires coordinating that cutoff; the gift card setting is unrelated.
- **A page can stay open past 07:00** → Recheck when the buyer edits the schedule or submits. No background timer is needed.
- **The restriction ends at Add to Cart** → Magento still accepts both modes and does not enforce the Christmas minimum. A same-day gift added before 07:00 but purchased after 07:00 can send immediately after checkout. This is accepted; no new checkout validation or cart migration is required.
- **A configured gift cannot be edited** → Buyers remove it and add a replacement. Magento remains authoritative for availability, duplicate detection, date validity at checkout and order pricing.
