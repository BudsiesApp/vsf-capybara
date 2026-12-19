# Tasks

## 1. Integrate the optional Top block

- [ ] 1.1 Add `MBlockStory` to the default description in `form-with-images-gallery.vue` as described in [Decisions](design.md#decisions). Cover the exact `customPajamas_bundle_creation_page_top` slug and single placement between short description and price in a mounted form test. Verify a custom description or `CUSTOMIZE` mode suppresses the SKU block.
- [ ] 1.2 Include the active Top full slug alongside Product Details in the form’s existing tracker and forward `story-rendered`. Exercise the real tracker in a focused form test: verify one `form-ready` after both reports, no dependence on suppressed Top, and no stale content or completion after a SKU switch. Run the affected form and Forevers readiness tests and lint the changed files.
- [ ] 1.3 Record the [Pet Pillows pre-release check](design.md#migration-plan) in the ticket’s Deployment instructions. Verify the saved instruction includes both links, timing before Petsies release and referral of duplicate shipping or cancellation copy to Petsies editors.

## 2. Inspect the integrated form

- [ ] 2.1 Inspect the local storefront in a browser at desktop and mobile widths. Use a local Block Reference fixture for `/custom-pajamas/` if needed. Confirm one message in the intended position, unchanged spacing for missing and empty content, usable price and form controls, and a single matching introduction on `/forevers/customize-later/` and `/forevers/create/`.
