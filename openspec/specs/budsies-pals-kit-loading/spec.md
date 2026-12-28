# budsies-pals-kit-loading Specification

## Purpose

Resolve the Budsies Pals Kit form's product and hospital choices for the current visit.

## Requirements

### Requirement: Kit lookup errors affect only the current visit

If the combined product lookup fails in the browser, the Budsies Pals Kit SHALL show the existing error page only for the active kit visit. Successful loads, including a confirmed missing kit, SHALL keep their existing behavior.

#### Scenario: Product request fails
- **WHEN** the combined kit and Pals product search rejects while the kit page is active
- **THEN** the existing error page replaces the placeholder and no successful kit impression is emitted

#### Scenario: Customer leaves before failure
- **WHEN** the kit lookup rejects after the customer leaves, including while the next address is still resolving
- **THEN** the failed kit visit does not redirect the customer

#### Scenario: The products are available
- **WHEN** the products load in the browser or are supplied by server rendering
- **THEN** the kit form opens with the existing hospital choices and normal page impression
