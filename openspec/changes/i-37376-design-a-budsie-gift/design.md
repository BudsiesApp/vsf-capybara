# Design

## Context

See the [proposal](proposal.md) and [purchase behavior](specs/design-a-budsie-gift/spec.md). This is a Budsies theme change. The VSF app provides the product, cart, currency and checkout contracts. Magento's `gift-voucher-purchase` capability supplies a virtual product with native custom options, locks configured lines and preserves the catalog SKU on the order. The existing gift card constructor sells a different product with a different payload.

## Goals / Non-Goals

**Goals:** Use one product load, one local gift form and one mapping between catalog options and saved gift details. Keep ordinary product and cart line behavior intact. Align the cart's shipping estimate with checkout for every Budsies cart.

**Non-Goals:** A layout registry, a second product loader, a separate gift store or checkout, changes to shared cart identity, or a new CMS content model.

## Decisions

### Keep the standard product lifecycle

In `pages/Product.vue`, branch on the loaded SKU after `ProductStructuredData`. Replace the details, description and related products together for this SKU. Load the gift layout asynchronously with its own artwork imports so other products need neither. Pass the loaded product and stock through; apply the same loading, availability and managed-stock constraints as `m-product-add-to-cart.vue` to both actions. A separate route would duplicate server rendering, visibility checks, metadata, canonical URL and navigation handling.

Keep `useStoryblokReadinessTracker` as the sole page-ready emitter. For the voucher, substitute a gift layout readiness key for the absent description dependency. Signal that key from the mounted layout via `onStoryRendered`. Empty dependencies could fire before the async component loads. The tracker resets on SKU changes; form changes and external review rendering are not new page visits.

`layouts/Default.vue` already renders the promotion banner separately from navigation and the header. Omit that banner for this product using a local condition on the standard product route and voucher SKU. Keep the rest of the shell and other routes intact. No promotion configuration is needed.

### Reuse the theme's content and form components

Keep the campaign copy, including the import fees and VAT notice, in theme translations. Package the supplied illustrations, including the provisional ones, as replaceable theme assets. Render them with `BaseImage` and an explicit aspect ratio so the page does not move as they load; a replacement with other proportions needs its ratio updated. Use the existing accordion and `components/storyblok/ProductReviews.vue` with `ProductReviewsWidget.PRODUCT_REVIEWS` and the established artwork-based Budsie product ID `11` (`CustomBudsie1_bundle`). The gift card page's testimonial carousel is store-wide and would show the wrong reviews.

Share one Vue 2.7 composable across the responsive sections. Start with one Budsie and the US destination. Derive the active names, preview, instructions and summary from its fields. Render entered text as text, retaining message line breaks. Use the existing quantity selector, Storefront UI inputs, radios, buttons and headings, and `m-multiselect.vue` for the destination and time zone. The zone field accepts free text because browsers omit valid IANA aliases from their list. Take colors and control styles from the gift card constructor's shared `_form.scss`, so both gift pages change together. Use one vee-validate v3 form and submit handler, with field-level feedback and a focus target for the first invalid control. Count characters consistently with Magento's 100-character single-line and 240-character message limits; never silently truncate. The numbered names are optional in catalog metadata but required up to the selected quantity.

### Resolve prices and purchase options from the same product

Use the app's base-currency `PRODUCT_PRICE_DICTIONARY` and `PriceHelper.getFinalPrice`, add the selected option value's fixed price, then multiply by quantity before converting and formatting once using the active currency. Use that result for every page total. The cart and checkout use their existing server line totals, including any discounts. The theme never supplies a price override.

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

Default to Christmas morning while available. Otherwise, on load or when replacing an expired preset, select “Pick another date” and clear the date, including any previously hidden selection. Keep a buyer's explicit custom date when still valid. If a zone change or submission invalidates a selected send time, mark the date field, ask for a later date and stop submission. Use the existing invalid-field focus behavior for both purchase actions. The form subheading and recipient instructions follow the selected choice; the hero, price strip and four story sections keep their Christmas copy.

Restoring immediate delivery requires a separate storefront change and release when requested. There is no date-based switch or configuration setting to restore it.

### Use the normal cart with a fresh option list per submission

Build a new product copy with `qty` and `product_option.extension_attributes.custom_options` entries (`option_id`, `option_value`), using string values and consistent option order. This is the native shape produced by `product/setCustomOptions` without writing personal data into the shared current product or carrying removed fields into the next gift. Dispatch `cart/addItem` once, handle stock notifications and server rejections as in `use-constructor.ts`, and navigate to `detailed-cart` only on success.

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

- **Campaign wording and artwork can change** → Theme changes require a storefront release. Keep the supplied notice pending Scott or Frankie's wording confirmation before release; replace provisional illustrations by swapping files.
- **The email time is a campaign assumption** → Both choices use 07:00 in the recipient's zone to match the voucher invitation schedule. A schedule change requires coordinating that cutoff; the gift card setting is unrelated.
- **A page can stay open past 07:00** → Recheck when the buyer edits the schedule or submits. No background timer is needed.
- **The restriction ends at Add to Cart** → Magento still accepts both modes and does not enforce the Christmas minimum. A same-day gift added before 07:00 but purchased after 07:00 can send immediately after checkout. This is accepted; no new checkout validation or cart migration is required.
- **A configured gift cannot be edited** → Buyers remove it and add a replacement. Magento remains authoritative for availability, duplicate detection, date validity at checkout and order pricing.
