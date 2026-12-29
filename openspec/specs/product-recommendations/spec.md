# product-recommendations Specification

## Purpose

Keep optional recommendations relevant and let customers continue shopping when searches fail.

## Requirements

### Requirement: Post-add offers use available lists

After adding a product, the browser SHALL show available offers for that product even if another lookup fails. If none are available it SHALL proceed to the cart. Only the active offers visit for the current product may redirect or report impressions.

#### Scenario: Only one offer list loads
- **WHEN** a cross-sell or upsell lookup fails and the other list has offers
- **THEN** the successful offers appear and only displayed lists generate impressions

#### Scenario: No offers can be shown
- **WHEN** the parent or offer requests fail while the customer is still on that offers page and no current offers are available
- **THEN** the cart replaces the empty offers page

#### Scenario: Customer continues before offers settle
- **WHEN** a lookup fails after the customer continues to the cart or checkout, leaves for another page or changes the parent product
- **THEN** the superseded load neither redirects to the cart nor reports impressions, including while the next address is still resolving

### Requirement: Related products belong to the current product

After a failed related-product or upsell search the storefront MUST NOT display the previous product's list.

#### Scenario: A different product fails to load recommendations
- **WHEN** a product with related items is followed by one whose related search fails
- **THEN** the previous recommendations disappear and the current product stays usable

### Requirement: Order-history suggestions finish loading

Order history SHALL finish loading suggestions on failure, showing available suggested products and hiding an empty section.

#### Scenario: Some suggested products are known
- **WHEN** the request for remaining suggested products fails
- **THEN** the available suggestions appear and the order list remains usable

#### Scenario: No suggestions are available
- **WHEN** the suggestion lookup fails with no products to display
- **THEN** loading ends and the empty section stays hidden
