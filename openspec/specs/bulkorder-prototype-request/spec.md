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

### Requirement: The cart opens only with the selected quote's prototype loaded

After a quote is selected, the form SHALL open the cart and report the added prototype to analytics once, when the cart loads. While the cart cannot be loaded, submitting the same choice again SHALL load the cart without selecting the quote again.

#### Scenario: The cart cannot be loaded
- **WHEN** Magento accepts the quote and the following cart load fails
- **THEN** the form stays open and says “Your quote was selected, but your cart could not be loaded. Please try again.”
- **AND** nothing is reported to analytics

#### Scenario: The shopper tries again
- **WHEN** the shopper submits the same choice after that failure and the cart loads
- **THEN** the cart opens without a second prototype and the add is reported once

#### Scenario: The shopper changes the choice
- **WHEN** the shopper selects another quote or changes the 3D rendering choice after that failure and submits
- **THEN** the new choice is sent
