# Spec Delta

## Purpose

Show shoppers which cart changes are pending and what Magento accepted.

## ADDED Requirements

### Requirement: Cart controls reflect pending changes
During an add, edit, quantity request, deletion or pull, the theme SHALL disable Add to cart on every page and form, plus quantity, Edit, Remove and option controls on every row.

#### Scenario: Quantities are waiting to be sent
- **WHEN** a shopper changes a quantity during the one-second delay
- **THEN** selectors stay usable and display the latest targets while the other cart changes remain disabled
- **AND** prices, totals and the cart count still reflect confirmed quantities

#### Scenario: Shopper leaves the cart
- **WHEN** the shopper navigates within the storefront before the delay ends
- **THEN** the cart page or checkout entry sends the waiting quantities immediately

### Requirement: Open rows follow saved customizations
The row SHALL use the latest saved selections for display and subsequent edits. Its option controls SHALL stay disabled until its own edit and totals refresh finish.

#### Scenario: Another tab or a pull changes a name
- **WHEN** the shopper removes an upgrade on the open row
- **THEN** the row shows and submits the new name and offers Restore after a successful removal, even across a quantity change

#### Scenario: An option edit fails
- **WHEN** Magento rejects the edit or its response is lost
- **THEN** the row shows the options on the current line and reports no upgrade success

### Requirement: Feedback follows the cart result
The theme SHALL show cart errors once without a prefix, keep failed forms open and reserve success messages and navigation for confirmed changes. The extra-charge page SHALL show the cart error if either removal or addition fails.

#### Scenario: A product is added again
- **WHEN** the standard button receives confirmation of a first or repeat add
- **THEN** it shows “Product has been added to the cart!” unless that message is already visible

#### Scenario: A row is removed
- **WHEN** the shopper requests removal
- **THEN** the row stays visible until confirmation, then the page announces “Product removed from cart.” and focuses the next row, previous row or empty-cart heading
- **AND** a rejection leaves the row in place without moving focus or announcing success
