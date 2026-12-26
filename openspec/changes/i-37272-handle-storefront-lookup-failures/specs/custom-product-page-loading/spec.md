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
- **WHEN** a request fails after the customer switches products or leaves the form, including while the next address is still resolving
- **THEN** the failure does not redirect the customer away from the new destination

#### Scenario: Search succeeds without a matching product
- **WHEN** the catalog successfully returns no match for the requested custom product
- **THEN** the page keeps the existing missing-product behavior without the new failure redirect

#### Scenario: Another form opens after rush service recovery
- **WHEN** the required rush lookup rejected on one form and the customer opens another form after recovery in the same tab
- **THEN** the new form can load normally without a page reload

### Requirement: Wizard product choice after a failed draft lookup

After a failed draft restore, the wizard SHALL allow saving over the existing draft only after the customer's own successful product selection. Page preselection SHALL leave the draft available for restoration on the next visit.

#### Scenario: Explicit choice after failure
- **WHEN** the customer chooses the same or another product after a failed restore
- **THEN** the wizard can advance and new work can replace the prior photos and answers

#### Scenario: No customer choice
- **WHEN** the page preselects a product and the customer leaves or reloads after a failed restore without choosing a product
- **THEN** the next visit attempts to restore the saved draft unchanged
