# detailed-cart-totals-loader Specification

## Purpose

Show shoppers that the first total is provisional and prevent the refresh from overwriting changes made with the detailed cart's quantity selector.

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

### Requirement: The quantity selector is disabled during the first totals refresh

The detailed cart SHALL disable quantity selectors during cart synchronization or while totals are refreshing without usable server totals for the current cart. When neither condition holds, the selectors SHALL be usable again, including after a failed refresh. The additional wait for totals SHALL NOT extend to Edit, Remove or option controls.

#### Scenario: The shopper tries to increase quantity before the first totals arrive
- **WHEN** cart synchronization ends with two units saved and the shopper tries to increase the quantity to three using the detailed cart's selector while the first totals are pending
- **THEN** the selector remains disabled and no local quantity change or server write occurs
- **AND** when the first totals arrive the cart shows two units with the matching server total and the selector becomes usable
- **AND** if the shopper then changes the quantity to three and the server accepts it, the settled cart shows three units and the corresponding server total

#### Scenario: The first refresh fails with the cart still present
- **WHEN** cart synchronization is over and the first refresh ends without usable totals
- **THEN** the shopper can change the quantity without first having to retry totals

#### Scenario: A refresh starts with usable totals
- **WHEN** the current cart already has usable server totals
- **THEN** cart synchronization still disables the quantity selector, but a totals refresh alone does not

### Requirement: Other refreshes do not gain a totals overlay

A refresh alone SHALL NOT show the detailed cart loader when current-cart totals are already available. Checkout SHALL retain its own summary behavior.

#### Scenario: Coupon or item changes refresh an existing total
- **WHEN** a customer applies or removes a coupon or adds to a cart with usable totals and only the refresh is running
- **THEN** the totals section has no blocking loader

#### Scenario: Checkout refreshes totals
- **WHEN** a customer proceeds through checkout and totals refresh
- **THEN** the detailed cart loader does not appear over the checkout summary
