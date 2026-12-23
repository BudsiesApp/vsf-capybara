# Proposal

## Why

When Marketing sets a full web address as the link of a promotional image banner, the storefront appends that address to the current path, for example `/selfies-services/https://www.budsies.com/giftcards/`. On December 16–17, 2026 this led shoppers to the 404 page 11 times in 10 sessions.

## What Changes

- An image banner with a full web address opens exactly that address.
- An image banner with a storefront path keeps opening that page on the current storefront, without a page reload in the same tab.
- The campaign's tab setting, the new-tab announcement and the plain image of a banner without a link stay as they are.

## Capabilities

### New Capabilities

- `promotional-image-banner-link`: Where a promotional image banner leads for each supported link format, and how it opens.

### Modified Capabilities

None.

## Impact

The change affects `components/storyblok/PromoCampaignBanner.vue` and adds a component test. The Petsies, Budsies, Budsies Education, Waggables and Bulk Orders theme branches contain the same component. Magento and the campaign data need no changes. The campaign title link is part of the storefront application and changes there.
