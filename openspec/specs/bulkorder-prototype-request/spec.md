# bulkorder-prototype-request Specification

## Purpose

Take a shopper from a Bulk Orders quote to a cart with its sample prototype, once per choice.

## Requirements

### Requirement: A failed prototype request keeps the form usable

The quotation form SHALL show an error and accept another submission when the cart cannot be created or the quote cannot be selected. It MUST NOT select a quote without a cart.

#### Scenario: The cart is not created
- **WHEN** the cart request fails or ends without a cart
- **THEN** the quote is not selected, the form shows “Something went wrong. Please try again.” and can be submitted again

#### Scenario: The quote is not selected
- **WHEN** the quote selection fails
- **THEN** the form shows the same error, stays open and reports no add to analytics
