# cart-change-feedback Specification

## Purpose
Show shoppers which cart changes are pending and what Magento accepted.

## Requirements

### Requirement: Cart controls reflect pending changes
The theme SHALL disable Add to cart, alteration submissions and every row's quantity, Edit, Remove and option controls until the last overlapping write or pull ends.

#### Scenario: Quantities are waiting to be sent
- **WHEN** a shopper changes a quantity during the one-second delay
- **THEN** only selectors remain usable and show pending values, and each row price follows its selector until the change is confirmed or rejected
- **AND** the order summary, totals and counts use confirmed quantities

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
- **AND** when nothing was saved, Restore stays available for the options that were removed before

### Requirement: Feedback follows the cart result
The theme SHALL show cart errors once without a prefix and keep failed forms open. A change confirmed by the recovery pull SHALL follow the usual success path without an error. The extra-charge page SHALL show either removal or add errors.

#### Scenario: A product is added again
- **WHEN** the standard button receives confirmation of a first or repeat add
- **THEN** it shows “Product has been added to the cart!” for a new line and “Product quantity has been updated!” for a product that already had one, unless that message is already visible

#### Scenario: A row is removed
- **WHEN** the shopper requests removal
- **THEN** the row stays visible and faded until confirmation, then the page announces “Product removed from cart.” and focuses the next row, previous row or empty-cart heading
- **AND** rejection restores the row's normal look and never announces success; focus stays on a retained row
