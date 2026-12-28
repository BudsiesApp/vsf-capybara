# education-gift-card-coverage Specification

## Purpose

Keep the coverage of Budsies gift cards accurate when a buyer opens the same cart or checks out on Education.

## Requirements

### Requirement: Education respects the saved estimate

Education SHALL show the same product coverage as Budsies in the cart and compact checkout. An estimate that excluded shipping and tax SHALL retain its quantity and product without a shipping phrase, dangling separator or tax claim. Only the cart SHALL list selected upgrades.

#### Scenario: Restore an excluded Budsies estimate
- **WHEN** Education restores a Budsies card for two upgraded products with Canada saved and shipping and tax excluded
- **THEN** cart and checkout show the quantity and product under Covers without claiming shipping to Canada or tax coverage
- **AND** the cart still names the selected upgrades

#### Scenario: Included or older estimate
- **WHEN** a product estimate included shipping and tax or predates the inclusion flag
- **THEN** cart and checkout retain the existing shipping phrase with the saved country

#### Scenario: No product estimate
- **WHEN** a card carries only the email choice or has no builder choices
- **THEN** neither cart nor checkout shows Covers
