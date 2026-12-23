# promotional-image-banner-link Specification

## Purpose
Take shoppers who click a promotional image banner to the page Marketing chose for the campaign, whether the link is a full web address or a storefront path.

## Requirements

### Requirement: Image banner opens the campaign link

A promotional image banner with a link SHALL open the page Marketing chose from any storefront page, for both the desktop and the mobile image. A full web address SHALL open exactly as configured. A path that starts with `/` and matches the address of a storefront page, including its letter case, SHALL open that page on the current storefront, without a page reload when it opens in the same tab.

#### Scenario: Full web address from the homepage
- **WHEN** the banner link is `https://www.budsies.com/giftcards/` and a shopper clicks the banner on the homepage
- **THEN** the browser opens `https://www.budsies.com/giftcards/`

#### Scenario: Full web address from a nested page
- **WHEN** the banner link is `https://www.budsies.com/giftcards/` and a shopper clicks the banner on `/selfies-services/`
- **THEN** the browser opens `https://www.budsies.com/giftcards/`, not an address under `/selfies-services/`

#### Scenario: Storefront path in the same tab
- **WHEN** the banner link is `/giftcards/`, the campaign opens links in the same tab, and a shopper clicks the banner on the homepage or on `/selfies-services/`
- **THEN** `/giftcards/` opens on the current storefront without a page reload

### Requirement: Image banner follows the campaign tab setting

The banner SHALL open both link formats in the same tab or in a new tab, as the campaign is configured. A banner that opens a new tab SHALL announce this to screen readers.

#### Scenario: New tab
- **WHEN** the campaign opens links in a new tab and a shopper clicks a banner linked to a full web address or a storefront path
- **THEN** the linked page opens in a new tab
- **AND** the link's accessible name says that it opens in a new tab

#### Scenario: Same tab
- **WHEN** the campaign opens links in the same tab and a shopper clicks a banner linked to a full web address or a storefront path
- **THEN** the linked page opens in the current tab
- **AND** the link has no new-tab announcement

### Requirement: Image banner without a link stays a plain image

A promotional image banner without a link SHALL display its image without any link.

#### Scenario: Campaign has no banner link
- **WHEN** the campaign supplies banner images without a link
- **THEN** the banner shows the image and clicking it does nothing
