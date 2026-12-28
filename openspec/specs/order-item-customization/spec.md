# order-item-customization Specification

## Purpose

Keep ordered-item customization available through partial catalog failures and protect unfinished work.

## Requirements

### Requirement: Failed bulk loads retain the last successful list

If the draft or product lookup fails, bulk customization SHALL end loading, show “Something went wrong. Please try again.” and retain the prior list and work. It MUST NOT show “No Customizable Order Items Found” or redirect on that failure.

#### Scenario: Initial load fails
- **WHEN** a required lookup fails before any list has loaded, including a rejected request for unknown order items
- **THEN** the existing general error replaces the loading placeholder and the empty-list message stays hidden

#### Scenario: Reload after confirmation fails
- **WHEN** a confirmation triggers a reload that fails
- **THEN** the form stays available with the last list and unfinished work, and the customer sees the general error on this page

### Requirement: Completion depends on a successful nonempty reload

After confirmation, the page SHALL redirect to order history only when the reload succeeds and every item in a nonempty customizable list is complete. A discontinued product absent from a successful lookup SHALL be excluded from this decision.

#### Scenario: All remaining items are complete
- **WHEN** a successful reload has one completed customizable item and one discontinued product
- **THEN** the customer proceeds to order history

#### Scenario: All products are discontinued
- **WHEN** the drafts load and the successful product lookup finds none of their products available
- **THEN** the existing empty state appears without an automatic redirect

#### Scenario: Unfinished items remain
- **WHEN** a successful reload finds at least one customizable item unfinished
- **THEN** the customer stays on the page with the remaining form

### Requirement: Optional upgrades cannot block customization

An ordered-item form with its required data SHALL open without the upgrade step if an optional upgrade is unavailable. The form SHALL remain mounted during the order reload after confirmation.

#### Scenario: Order references an unavailable upgrade
- **WHEN** the upgrade lookup rejects or successfully finds no upgrade product
- **THEN** the customer can customize the main item once loading settles, without the unavailable upgrade

#### Scenario: Upgrade is available
- **WHEN** the referenced upgrade loads successfully
- **THEN** the existing upgrade step remains available

#### Scenario: Confirmation reloads the order
- **WHEN** confirmation succeeds with an available upgrade and the wizard reloads the order before advancing
- **THEN** the same wizard stays mounted during loading and opens the upgrade step on success without restarting
