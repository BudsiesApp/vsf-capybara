# Proposal

## Why

Petsies editors currently maintain the same gift card message in 11 Magento short descriptions. An optional Storyblok Top block lets editors choose the products that show a message and update the shared copy once.

## What Changes

- On every storefront using the Images Gallery creation form, show the current SKU’s Creation Page – Top block once between the Magento short description and the price on desktop and mobile.
- Support direct content and Block Reference. Keep the existing spacing when the block is missing or empty, and switch content with the product.
- Preserve custom introductions, including Forevers Customize Later, and existing order customization.
- Include a pre-release check for shipping and cancellation copy already published for Pet Pillows.

## Capabilities

### New Capabilities

- `images-gallery-creation-content`: Placement, selection and readiness of optional introductory content on Images Gallery creation pages.

### Modified Capabilities

None.

## Impact

The change belongs to the shared `vsf-capybara` form and its tests. Petsies and Budsies have matching creation routes today. Existing Storyblok delivery, Block Reference resolution and form readiness support the change. No new routes, CMS schema, API changes or Magento content migration are required.
