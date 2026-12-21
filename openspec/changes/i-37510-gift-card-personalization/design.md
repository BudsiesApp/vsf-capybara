# Design

## Context

`pages/GiftCardConstructor.vue` mounts the shared app form and supplies store-specific slots. `components/molecules/m-gift-card-details.vue` renders both cart and compact checkout details. Its single “To” row currently places the saved email beside the recipient's name. The matching app change contains the interactive reference at `openspec/changes/i-37510-gift-card-personalization/mockups/gift-card-personalization.html` in `vue-storefront`.

## Goals / Non-Goals

Keep theme responsibilities to presentation, translations and route integration. The app change `i-37510-gift-card-personalization` owns the shared controls, image loader, calculations, validation, cart options and `gift-card-cart-presentation` contract. Keep existing brand assets, typography, marketing and the Budsies seasonal slot. No duplicate constructor logic or new persisted data.

## Decisions

- Start common theme changes in `petsies-theme`. Both branches have the same cart detail component and tests. Carry the Petsies edits to Budsies unchanged. Each route passes `petsiesConstructorConfig` or `budsiesConstructorConfig` to the same `ConstructorPage` in the app. Keep products, labels, memorial eligibility, upgrade behavior and scheduling differences in those configurations. Theme differences stay in translations, fonts, colors, artwork and marketing slots including the Budsies kit.
- Budsies supplies the existing `promotion` slot below the complete form and its action bar, before How it works. Keep `kitAvailable` from `creativityKitInSeason` on mount as the only visibility check. Step changes and edits leave the kit image and `/gift-box/` link in place. Petsies supplies no kit content.
- Only Petsies enables the optional checkbox “Show memorial-friendly designs first” with “We’ll also show relevant memorial upgrades.” The shared form records `yes` while checked and `unanswered` otherwise. Unchecking clears keepsakes and recalculates the balance. Existing cart lines with `no` retain their identity.
- Both stores use the shared layout. The desktop card and links stay on the left, shrink proportionally as needed and scroll at full size in very short windows. The Amount calculation follows the form and the Delivery review precedes it. On desktop Amount and all mobile steps the bar holds the only primary action and stops before Reviews and FAQ.
- Translate the desktop Amount prompt for disabled Next, the fixed delivery question and named recipient option, the product prompt, recipient-specific upgrade explanation, separate shipping and tax labels and the rounding note. The note explains the calculated value without adding a cost row to Amount or the Delivery estimate.
- Use one translation for “How to print your card”. The shared constructor always offers one link in the note under the card on Personalize and among the card’s links on Amount. Delivery shows it only below Your email for Email it to me and omits it entirely for recipient delivery. These links and `/giftcards/#printing` open the app's shared guide.
- Preserve the [ticket guide's](https://redmine.gorbunov.studio/attachments/download/8135/37510-gift-card-mockup.html) sections, size and wording with two exceptions. Use “high-resolution 4 × 6 PNG” in the introduction and first photo-print step. End the introduction by explaining in plain language that buyers print the card themselves at home or at a photo shop. Use the same UX-approved wording on both branches. Include instructions for the home PDF with the code and the 4 × 6 PNG without it from launch, with no feature flag or alternate wording. #37512 supplies the files separately.
- Preserve existing controls, typography, colors and spacing where the mockup differs only slightly. Use the existing shared layout and page styles for new interactions. Change styling only where the new layout, readability or accessibility requires it. Avoid brand-specific overrides of shared constructor internals.
- In cart mode give `details.recipientName` and `details.recipientEmail` their own translated “For” and “Email to” labels. Render each when populated. Reuse the existing responsive detail rows, wrapping and escaped text. Keep compact checkout, sender, timing, physical-card exceptions, coverage and message disclosure intact. The saved address is authoritative across reloads. Inferring a destination choice from the checkout address would mislabel gifts sent to another address.
- An estimate excluding shipping and tax reaches the theme as an amount-only card. Use the existing absence of builder choices to omit Covers, just as for Other amount. Product and upgrade details end at the Delivery review and stay out of the cart, order and email.
- Keep `asyncData` and the theme configuration on each route. The picker is visible on first render; normal thumbnail requests may precede window load. The app's existing post-load batch handles speculative requests, reusing each image URL across steps. A second theme loader would duplicate requests. Check the [image contract](specs/gift-card-design-images/spec.md) through route rendering and the shared module's preload tests.
- Maintain each theme's translations and adapt its existing page fixtures, SSR, marketing and browser test helpers to enter both names before Amount and select recipient delivery explicitly for scheduling. Keep the app's common tests responsible for calculation and step behavior.

## Risks / Trade-offs

- The longer email label competes with narrow cart columns. Reuse inline labels and line wrapping. The app's single browser inspection per store covers image reuse and the phone cart with a long address alongside the constructor. Pair the app with each corresponding theme branch for that inspection and CI.

## Migration Plan

Use `37510-gift-card-personalization-petsies` against `petsies-theme` and `37510-gift-card-personalization-budsies` against `budsies-theme`, paired with `vue-storefront` branch `37510-gift-card-personalization`. Keep the shared change identical on both theme branches. Release or roll back each theme with the matching app revision. No dependency on #37512 or backend changes.
