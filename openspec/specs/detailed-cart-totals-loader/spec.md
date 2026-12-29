# detailed-cart-totals-loader Specification

## Purpose

Show shoppers that the first total is provisional while letting them change quantities before it arrives.

## Requirements

### Requirement: The detailed cart covers the summary while the first totals load

The detailed cart SHALL show its existing totals-section loader during cart synchronization and while a refresh is running without usable server totals for the current cart. Once neither condition holds, it SHALL release the section even if the refresh failed.

#### Scenario: The customer reaches the cart before the first totals
- **WHEN** a customer opens the detailed cart after the first add while cart synchronization has finished but the first totals are still loading
- **THEN** the loader covers the totals and blocks clicks on the summary actions until the totals arrive
- **AND** the updated summary becomes usable without reloading the page

#### Scenario: The first refresh fails
- **WHEN** the refresh ends without usable totals and cart synchronization has finished
- **THEN** the loader disappears and the customer can use “Refresh totals” wherever it is already offered

#### Scenario: Cart synchronization runs with totals already available
- **WHEN** the cart synchronizes, for example after a quantity change
- **THEN** the loader remains visible for the duration of that synchronization

### Requirement: The quantity selector does not wait for totals

The detailed cart SHALL disable quantity selectors during cart synchronization. A totals refresh alone, including the first one, SHALL NOT disable them. Totals that arrive after the shopper changes a quantity SHALL NOT restore the previous quantity.

#### Scenario: The shopper increases quantity before the first totals arrive
- **WHEN** cart synchronization ends with two units saved and the shopper increases the quantity to three using the detailed cart's selector while the first totals are pending
- **THEN** the selector accepts the change and the cart keeps three units when the first totals arrive with two
- **AND** once the server accepts the change, the settled cart shows three units and the corresponding server total

#### Scenario: The first refresh fails with the cart still present
- **WHEN** cart synchronization is over and the first refresh ends without usable totals
- **THEN** the shopper can change the quantity without first having to retry totals

#### Scenario: The cart synchronizes
- **WHEN** the cart synchronizes, with or without usable server totals
- **THEN** the quantity selector is disabled until that synchronization ends

### Requirement: Other refreshes do not gain a totals overlay

A refresh alone SHALL NOT show the detailed cart loader when current-cart totals are already available. Checkout SHALL retain its own summary behavior.

#### Scenario: Coupon or item changes refresh an existing total
- **WHEN** a customer applies or removes a coupon or adds to a cart with usable totals and only the refresh is running
- **THEN** the totals section has no blocking loader

#### Scenario: Checkout refreshes totals
- **WHEN** a customer proceeds through checkout and totals refresh
- **THEN** the detailed cart loader does not appear over the checkout summary
