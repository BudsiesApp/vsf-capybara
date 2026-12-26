# Spec Delta

## Purpose

Give customers a way forward when a customization page cannot load its required product.

## ADDED Requirements

### Requirement: Required product failures end the current form visit

Custom product forms, ordered-item forms and Forevers customize-later SHALL show the existing error page when their required product lookup fails during the current visit. A successful search with no matching product SHALL retain its existing behavior.

#### Scenario: Required form lookup rejects
- **WHEN** a single-product form loads or changes product, or Forevers loads its product list, and the required lookup fails
- **THEN** the existing error page replaces the placeholder without a successful product impression for the failed load

#### Scenario: Customer moves on
- **WHEN** the failed request belongs to a form or product the customer has already left or replaced
- **THEN** the failure does not redirect the customer away from the new destination

#### Scenario: Search succeeds without a matching product
- **WHEN** the catalog successfully returns no match for the requested custom product
- **THEN** the page keeps the existing missing-product behavior without the new failure redirect
