# Design

## Context

See the [proposal](proposal.md) and [purchase behavior](specs/design-a-budsie-gift/spec.md). This is a Budsies theme change. The VSF app provides the product, cart, currency and checkout contracts. Magento's `gift-voucher-purchase` capability supplies a virtual product with native custom options, locks configured lines and preserves the catalog SKU on the order. The existing gift card constructor sells a different product with a different payload.

## Goals / Non-Goals

**Goals:** Use one product load, one local gift form and one mapping between catalog options and saved gift details. Keep ordinary product and cart paths intact.

**Non-Goals:** A layout registry, a second product loader, a separate gift store or checkout, changes to shared cart identity, or a new CMS content model.

## Decisions

### Keep the standard product lifecycle

In `pages/Product.vue`, branch on the loaded SKU after `ProductStructuredData`. Replace the details, description and related products together for this SKU. Load the gift layout asynchronously with its own artwork imports so other products need neither. Pass the loaded product and stock through; apply the same loading, availability and managed-stock constraints as `m-product-add-to-cart.vue` to both actions. A separate route would duplicate server rendering, visibility checks, metadata, canonical URL and navigation handling.

Keep `useStoryblokReadinessTracker` as the sole page-ready emitter. For the voucher, substitute a gift layout readiness key for the absent description dependency. Signal that key from the mounted layout via `onStoryRendered`. Empty dependencies could fire before the async component loads. The tracker resets on SKU changes; form changes and external review rendering are not new page visits.

`layouts/Default.vue` already renders the promotion banner separately from navigation and the header. Omit that banner for this product using a local condition on the standard product route and voucher SKU. Keep the rest of the shell and other routes intact. No promotion configuration is needed.

### Reuse the theme's content and form components

Keep the campaign copy, including the import fees and VAT notice, in theme translations. Package the supplied illustrations, including the provisional ones, as replaceable theme assets. Use the existing accordion and `components/storyblok/ProductReviews.vue` with `ProductReviewsWidget.PRODUCT_REVIEWS` and the established artwork-based Budsie product ID `11` (`CustomBudsie1_bundle`). The gift card page's testimonial carousel is store-wide and would show the wrong reviews.

Share one Vue 2.7 composable across the responsive sections. Start with one Budsie and the US destination. Derive the active names, preview, instructions and summary from its fields. Render entered text as text, retaining message line breaks. Use the existing quantity, input and searchable select components where applicable. Use one vee-validate v3 form and submit handler, with field-level feedback and a focus target for the first invalid control. Count characters consistently with Magento's 100-character single-line and 240-character message limits; never silently truncate. The numbered names are optional in catalog metadata but required up to the selected quantity.

### Resolve prices and purchase options from the same product

Use the app's base-currency `PRODUCT_PRICE_DICTIONARY` and `PriceHelper.getFinalPrice`, add the selected option value's fixed price, then multiply by quantity before converting and formatting once using the active currency. Use that result for every page total. The cart and checkout use their existing server line totals, including any discounts. The theme never supplies a price override.

Match `custom_options` and their `values` by SKU, not editable titles, positions or database IDs. Resolve `option_id` and the selected `option_type_id` at runtime. The following suffixes all use the `gift-voucher-` prefix:

| Option | Value |
| --- | --- |
| `child-name-1` through `child-name-5` | First names in order, only through `qty` |
| `destination` | `us`, `gb`, `au` or `other` choice ID |
| `recipient-name`, `recipient-email`, `sender-name` | Parent or guardian's name and email, and buyer's name |
| `message` | Optional message if supplied |
| `delivery-mode` | `now` for immediate or `scheduled` for either dated choice |
| `delivery-date`, `timezone` | Dated choices only: `YYYY-MM-DD` and the IANA identifier |

### Evaluate dates in one recipient zone

Initialize browser-specific state after mount so cached server HTML and hydration agree. Use `Intl.supportedValuesOf('timeZone')` with UTC and the browser's resolved zone to supply searchable names. The gift card settings restrict zones to a separately configured list; they do not govern vouchers. Reuse `constructorToday` and `validConstructorDate` from `src/modules/gift-card/helpers/constructor-timezones.ts` for calendar dates. Keep dates as strings without a UTC conversion.

Call `christmasDeliveryAvailable([{ value: zone, label: zone }], '07:00', now, 2026)` on initialization, zone change and submission. Passing just the selected zone gives the recipient's cutoff; the helper's October 25 opening precedes the December launch. Hide the expired preset and default to immediate delivery in its place. If submission discovers that the selected preset expired, use the existing field validation to explain the change before the buyer submits again. Preserve an explicit custom date and revalidate it against the local day. Keep the Christmas content in place.

### Use the normal cart with a fresh option list per submission

Build a new product copy with `qty` and `product_option.extension_attributes.custom_options` entries (`option_id`, `option_value`), using string values and consistent option order. This is the native shape produced by `product/setCustomOptions` without writing personal data into the shared current product or carrying removed fields into the next gift. Dispatch `cart/addItem` once, handle stock notifications and server rejections as in `use-constructor.ts`, and navigate to `detailed-cart` only on success.

`prepareProductsToAdd`, `productChecksum` and `productsEquals` already distinguish custom options. Keep a single submission in flight and rely on Magento to reject duplicates. A checksum match attempts a quantity update; a different option order after restoration can instead trigger a new add. `processUpdateServerItemResponse` restores the quantity or removes the rejected new line respectively. Let normal cart handling show Magento's error in either case. A separate checksum pre-check would miss reordered options.

### Read each summary from its own cart item

Use a theme adapter at the existing `getCartItemGiftCardDetails` call sites in `cart-line-item.vue`, `o-cart-items-table.vue` and `o-confirm-order.vue`. Delegate non-vouchers to that helper. For a voucher, join the line's saved `product_option.extension_attributes.custom_options` to its refreshed catalog `custom_options` by ID, using the SKU mapping in reverse. Read neither translated totals labels nor the current form.

Reuse `OrderContentItem.giftCardDetails` and `m-gift-card-details.vue` in cart and checkout modes. Extend `GiftCardDetails` locally in the theme with optional ordered child names. The app helper models Amasty cards and receives only `product_option`; changing that shared contract for one brand would require a second repository and still need the voucher's catalog metadata. The existing component already handles recipient, sender, message, delivery wording, `formatGiftCardDay` and `formatGiftCardZone`.

- Map `now` to `immediate`; for `scheduled`, keep the saved calendar day and zone, using `christmas` for December 25 and `scheduled` otherwise. Both modes show child names when present.
- Map coverage to `budsie`, the line quantity, no upgrades and the selected country code. Use `US`, `GB` and `AU` with the existing country helper. Translate `Other International` directly for `other` because it has no country code.
- In `pages/DetailedCart/cart-line-item.vue`, omit generic option disclosure and the quantity selector for vouchers. Keep the normal quantity, line price and Remove action. The existing sidebar, desktop review and mobile review already render the shared details.

## Risks / Trade-offs

- **Campaign wording and artwork can change** → Theme changes require a storefront release. Keep the supplied notice pending Scott or Frankie's wording confirmation before release; replace provisional illustrations by swapping files.
- **The email time is a campaign assumption** → The preset uses 07:00 in the recipient's zone to match the voucher invitation schedule. A schedule change requires coordinating that cutoff; the gift card setting is unrelated.
- **An idle page can display the preset past 07:00** → Accept this until the zone changes or the buyer submits. No background timer is needed.
- **A configured gift cannot be edited** → Buyers remove it and add a replacement. Magento remains authoritative for availability, duplicate detection, date validity at checkout and order pricing.
