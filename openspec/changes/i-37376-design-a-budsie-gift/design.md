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

Use the launch campaign's December 25, 2026 and 07:00 local cutoff. Compare `Intl.DateTimeFormat` calendar and 24-hour time parts in the selected zone. The constructor's seasonal check considers multiple zones and a separate opening date. Here only the selected zone matters. Reevaluate on initialization, zone change, passage of the cutoff and submission. A mounted page can refresh at minute boundaries and release its timer on unmount. If Christmas expires, replace that choice with immediate delivery; preserve an explicit custom date and revalidate it against the local day. Do not advance to next year's Christmas or replace seasonal content.

### Use the normal cart with a fresh option list per submission

Build a new product copy with `qty` and `product_option.extension_attributes.custom_options` entries (`option_id`, `option_value`), using string values and consistent option order. This is the native shape produced by `product/setCustomOptions` without writing personal data into the shared current product or carrying removed fields into the next gift. Dispatch `cart/addItem` once, handle stock notifications and server rejections as in `use-constructor.ts`, and navigate to `detailed-cart` only on success.

`prepareProductsToAdd`, `productChecksum` and `productsEquals` already distinguish custom options. The add mutation increases quantity on an identical match, which Magento forbids. Check for an identical configured line before dispatch using the existing cart equality logic and report it as already in the cart. Keep a single submission in flight. No generated line IDs, changes to shared equality or parallel persistence are needed.

### Read each summary from its own cart item

Join the line's selected options to its catalog option definitions by ID, using the same SKU mapping in reverse. VSF restores `product_option` from Magento and refreshes `custom_options` from the catalog. Read raw selections rather than matching translated totals labels or using the current form. Preserve the selected local day and zone. Use one typed theme helper and one read-only details component, retaining the existing line quantity and price display.

- In `pages/DetailedCart/cart-line-item.vue`, replace generic option disclosure for vouchers, exclude them from `showQuantitySelector` and keep the existing Remove action.
- In `o-cart-items-table.vue`, pass optional voucher details through `OrderContentItem` to `o-order-content.vue` for the checkout sidebar and desktop review. Use the same details in the mobile review slot in `o-confirm-order.vue`.
- Leave `getCartItemOptions`, existing gift card details and other item types on their current paths.

## Risks / Trade-offs

- **Campaign wording and artwork can change** → Theme changes require a storefront release. Keep the supplied notice pending Scott or Frankie's wording confirmation before release; replace provisional illustrations by swapping files.
- **The email time is a campaign assumption** → The preset uses 07:00 in the recipient's zone to match the voucher invitation schedule. A schedule change requires coordinating that cutoff; the gift card setting is unrelated.
- **A configured gift cannot be edited** → Buyers remove it and add a replacement. Magento remains authoritative for availability, duplicate detection, date validity at checkout and order pricing.
