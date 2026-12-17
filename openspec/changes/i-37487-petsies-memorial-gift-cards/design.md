# Design

## Context

`GiftCardConstructor.vue` binds the selection model to `ConstructorSelection` and uses `useConstructor` for value, designs and both submit actions. `ConstructorUpgrades` already counts selected eligible preferences and derives its shortcut state. The app supplies catalog options, the adapted image flag and the cart contract. See the [approved storefront mockup](mockups/memorial-gift-card-page.html) for the question, upgrade rows and design picker. Its review controls, sample prices and starting example are illustrative; keep the constructor's catalog values and default product.

## Goals / Non-Goals

Keep one answer through changes of amount path, product and step. Offer suggestions without making a purchase decision for the buyer. Keep the question outside product-only controls and avoid new validation, storage, analytics or a separate upgrade panel.

## Decisions

### Ask once before either path

Make the question the first block in `ConstructorSelection`, immediately above “Already have a budget in mind?”. It stays in one place outside all amount, product and upgrade conditions. Bind the page-local `unanswered` initial value through the selection model. Use two native radios with values `yes` and `no`, grouped under the translated question as their accessible label. Style the labels like the amount buttons with a visible selected state and keyboard focus ring. Keep the existing estimate and full-balance explanation in `use-constructor-copy` and the existing upgrade introduction. Do not insert any copy when Yes is selected.

### Eligibility does not select anything

Use the app's catalog adapter with memorial options enabled only for Yes on a calculated gift. Render one list in `ConstructorUpgrades` with the usual row layout, price and image mapping. Append Memory Pocket then Heartbeat Sound Insert on Forevers; Huggables appends only Heartbeat Sound Insert after Sneak Peek and Weighted Plush. Use these translated row descriptions without a new heading or introductory line:

- Memory Pocket: “A zippered pocket sewn into their plush, to keep a little keepsake close.”
- Heartbeat Sound Insert: “A heart-shaped sound insert that gives their plush a heartbeat.”

Continue deriving `eligible` from the current product and `active` from `eligible` plus `preferences`. Keep `eligible` empty for amounts. `ConstructorUpgrades` receives the eligible list and full set price; valuation, recap and submitted codes use `active` only. Keep the existing weighted shipping test on the active SKU.

Apply the answer change in one selection update. On No remove only memorial preferences, including ones hidden by another product or amount. Never write selections on Yes. This preserves ordinary preferences, prevents Yes → No → Yes from silently adding cost and lets the shortcut become unchecked when new options appear. A separate remembered “all” state would instead opt the buyer into newly revealed charges. Turning the shortcut off still clears all preferences as in #37479.

### Sort the picker, not the selection

Keep the original adapted array for default selection, the existing ID watcher and `selectedDesign`. Feed `ConstructorPreviewPanel` a computed list: for Yes concatenate marked and unmarked designs in source order; otherwise use the original list. Keep the existing ID keys, titles, focus, previews and submitted `designId`. Never sort the product data in place or select the first item of the reordered list.

### Submit the answer independently

In the shared `submit` path include `budsies_gift_card_memorial_answer` under `product_option.extension_attributes` beside `am_giftcard_options`, outside the product-only builder choices spread. A skipped question sends `unanswered`. Presets and Other remain exact custom amounts. The app owns cart reconciliation; Magento owns persistence and Admin display.

## Risks / Trade-offs

- Existing selection and preview components handle the interaction (cost rung 2). The page needs a small amount of new logic (rung 4) for clearing hidden preferences and stable ordering. No extra store or API request is needed.
- A1 and A2 already come first. Use interleaved marked and unmarked designs to verify changes in both directions while a different design stays selected.

## Migration Plan

Ship with the companion app after Magento accepts the answer and publishes the flags. A page rollback can stop new submissions of this field while the app and Magento retain answers already saved.
