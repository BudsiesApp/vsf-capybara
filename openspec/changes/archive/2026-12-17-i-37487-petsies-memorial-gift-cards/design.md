# Design

## Context

`GiftCardConstructor.vue` binds the selection model to `ConstructorSelection` and uses `useConstructor` for value, designs and both submit actions. `ConstructorUpgrades` already counts selected eligible preferences and derives its shortcut state. The app supplies catalog options, the adapted image flag and the cart contract. See the [approved storefront mockup](mockups/memorial-gift-card-page.html) for the question, upgrade rows and design picker. Its review controls, sample prices and starting example are illustrative; keep the constructor's catalog values and default product.

## Goals / Non-Goals

Keep one answer through changes of amount path, product and step. Offer suggestions without making a purchase decision for the buyer. Keep the question outside product-only controls and avoid new validation, storage, analytics or a separate upgrade panel.

## Decisions

### Ask once before either path

Make the question the first block in `ConstructorSelection`, immediately above “Already have a budget in mind?”. It stays in one place outside all amount, product and upgrade conditions. Bind the page-local `unanswered` initial value through the selection model. Use two native radios with values `yes` and `no`, grouped under the translated question as their accessible label. Style the labels like the amount buttons with a visible selected state and keyboard focus ring. Keep the existing estimate and full-balance explanation in `use-constructor-copy` and the existing upgrade introduction. Do not insert any copy when Yes is selected.

### Offer eligible upgrades without switching them on

Use the app's catalog adapter with memorial options enabled only for Yes on a calculated gift. Render the ordered options from the app's `gift-card-constructor` contract in `ConstructorUpgrades` with the usual row layout, price and image mapping. Translate the [keepsake row descriptions](specs/petsies-memorial-gifts/spec.md#scenario-read-the-keepsake-descriptions) without adding a heading or introductory line.

Continue deriving `eligible` from the current product and `active` from `eligible` plus `preferences`. Keep `eligible` empty for amounts. `ConstructorUpgrades` receives the eligible list and full set price; valuation, recap and submitted codes use `active` only. Keep the existing weighted shipping test on the active SKU.

Apply the answer change in one selection update. On No remove only memorial preferences, including ones hidden by another product or amount. Never change upgrade preferences on Yes. This preserves ordinary preferences, prevents Yes → No → Yes from silently adding cost and lets the shortcut become unchecked when new options appear. A separate remembered “all” state would instead opt the buyer into newly revealed charges. Turning the shortcut off still clears all preferences as in #37479.

### Follow the picker order until the buyer picks a design

Keep `pickerDesigns` in `useConstructor`: for Yes concatenate marked and unmarked designs in source order; otherwise use the original list. With no marks both orders are identical. Use the mockup for layout; the app's `gift-card-constructor` selection rule supersedes its example of keeping the automatic selection after Yes.

Store only the buyer's explicit design ID for this gift. Replace the watcher that initializes `designId` from the catalog with a computed selection: use the manually picked design if present in the list, otherwise the first entry in `pickerDesigns`. Derive `designId` from `selectedDesign` so the step 1 live preview updates immediately on an answer change and the step 2 preview, checked thumbnail and submitted image agree. Keep the manual ID through Back, Edit and amount or product changes.

Record the pick from `ConstructorPreviewPanel` on explicit radio activation, even for the checked design. `SfRadio` forwards native input changes, which miss activation of the checked radio. Handle that activation as well as keyboard selection. Merely displaying or focusing the radio must leave selection automatic. Comparing old and new IDs cannot distinguish a deliberate pick of the current design from the default.

### Submit the answer independently

In the shared `submit` path include `budsies_gift_card_memorial_answer` under `product_option.extension_attributes` beside `am_giftcard_options`, outside the product-only builder choices spread. A skipped question sends `unanswered`. Presets and Other remain exact custom amounts. The app owns cart reconciliation; Magento owns persistence and Admin display.

## Risks / Trade-offs

- Existing selection and preview components handle the interaction (cost rung 2). The page needs a small amount of new logic (rung 4) for clearing hidden preferences and stable ordering. No extra store or API request is needed.
- Magento publishes the December holiday design first and moves Everyday first in January. Keep the picker independent of dates. Verify both automatic and manual selection with interleaved marked and unmarked designs.

## Migration Plan

Ship with the companion app after Magento accepts the answer and publishes the flags. A page rollback can stop new submissions of this field while the app and Magento retain answers already saved.
