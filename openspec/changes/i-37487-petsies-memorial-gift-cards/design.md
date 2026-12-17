# Design

## Context

`GiftCardConstructor.vue` binds the selection model to `ConstructorSelection` and uses `useConstructor` for value, designs and both submit actions. `ConstructorUpgrades` already counts selected eligible preferences and derives its shortcut state. The app supplies catalog options, the adapted image flag and the cart contract.

## Goals / Non-Goals

Keep one answer through changes of amount path, product and step. Offer suggestions without making a purchase decision for the buyer. Keep the question outside product-only controls and avoid new validation, storage, analytics or a separate upgrade panel.

## Decisions

### Ask once in Build your gift

Use a page-local `unanswered` initial value with `yes` and `no` as the two radio values. Bind it through the page's selection model, with the question as the accessible group label. Place it after the product grid and before upgrades, outside quantity, shipping and upgrade visibility conditions. Use the existing theme radio treatment, focus styles and translations. Show the approved line alongside the question after Yes, including on amount paths, so the upgrade panel itself stays absent when there are no options. Keep the existing estimate and full-balance explanation in `use-constructor-copy` and the upgrade introduction.

### Eligibility does not select anything

Use the app's catalog adapter with memorial options enabled only for Yes on a calculated gift. Give each keepsake a translated gift description and use the same price and image mapping as other upgrades. Continue deriving `eligible` from the current product and `active` from `eligible` plus `preferences`. Keep `eligible` empty for amounts. `ConstructorUpgrades` receives the eligible list and full set price; valuation, recap and submitted codes use `active` only. Keep the existing weighted shipping test on the active SKU.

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
