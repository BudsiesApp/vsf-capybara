# Spec Delta

## Purpose

Give shoppers immediate quantity feedback and show the confirmed outcome of each add or cart change, including when an add response is lost.

## ADDED Requirements

### Requirement: Show pending quantities only in their selectors

The selector SHALL display the requested value immediately. Line pricing, totals and cart count SHALL follow the confirmed quantity. The theme SHALL preserve pending changes through rerenders and in-app navigation.

#### Scenario: Two lines change within one second
- **WHEN** a shopper changes two quantities and a totals response arrives during the delay
- **THEN** both selectors keep their new values and each line submits once one second after its last click
- **AND** express checkout stays unavailable during the wait, writes and corresponding totals processing

#### Scenario: Immediate Edit
- **WHEN** the shopper changes quantity then clicks Edit before one second
- **THEN** the edit page opens after submission with the confirmed quantity, including the previous quantity on rejection
- **AND** saving writes the quantity shown on the form to the current line

#### Scenario: Immediate checkout or other navigation
- **WHEN** the shopper leaves the cart for checkout or another storefront page with unsent quantities
- **THEN** the changes are sent immediately and unmounting a row cannot lose or duplicate them
- **AND** checkout awaits quantity writes, including those started by a timer or earlier flush, before requesting checkout totals
- **AND** checkout continues with confirmed quantities even after an error

### Requirement: Announce only confirmed removals

The detailed cart SHALL disable quantity, Edit, Remove and option controls on all lines during a queued or running cart request. A line awaiting deletion SHALL remain visible until confirmation.

#### Scenario: Successful deletion
- **WHEN** the server confirms removal
- **THEN** the line disappears, “Product removed from cart.” is announced once and focus follows the existing next, previous or empty-cart behavior

#### Scenario: Failed deletion
- **WHEN** the server rejects removal of an existing item
- **THEN** the line remains, controls reactivate after recovery and there is no success announcement or removal focus change

### Requirement: Wait for the result of an uncertain add

For any add without a usable answer, the storefront SHALL keep the submission pending through the app's single recovery pull. It SHALL give no early feedback or navigation. A confirmed add SHALL follow the usual success path once.

#### Scenario: Add form awaits the pull
- **WHEN** the response is lost and the pull is pending
- **THEN** the form prevents a second submission and advances once if the app confirms the add
- **AND** if the pull fails or cannot confirm the add, the form retains the inputs and shows the connection error once

#### Scenario: Extra Charge add loses its response
- **WHEN** the preliminary removal succeeded or was unnecessary and the replacement add loses its response
- **THEN** the page opens the cart once if verification confirms the replacement, otherwise it shows the applicable connection or missing-cart message and stays open

### Requirement: Confirm every successful button add

The add-to-cart button SHALL show “Product has been added to the cart!” after a confirmed first or repeat add to the current cart unless the same confirmation is still visible. It SHALL NOT repeat a visible confirmation. Existing validation messages SHALL be preserved. Edits and cart quantity changes SHALL receive no success notification.

#### Scenario: Add to an existing line
- **WHEN** a shopper adds a product from the standard product page and adds it again after the first confirmation disappears
- **THEN** the page stays open and the second confirmed add shows the same added-product message again, with no quantity-updated message

#### Scenario: Quick repeat add
- **WHEN** another add succeeds while the same confirmation is still visible
- **THEN** the original confirmation remains visible without a second copy or a quantity-updated message

#### Scenario: Button add verified by a cart read
- **WHEN** a standard product loses its add response and the cart read confirms the add
- **THEN** the button uses the same added-product confirmation and duplicate suppression as for a direct success, without a connection error

#### Scenario: No confirmation for an unsuccessful or obsolete add
- **WHEN** an add is rejected, remains unconfirmed after a lost response or completes after the cart has been replaced
- **THEN** the button issues no success message for that attempt

### Requirement: Present one cart error in context

Add and edit forms, the add button and the cart page SHALL show the server error without a prefix. A connection failure SHALL show “Something went wrong. Please try again.” Only a missing cart may show both the API message and the missing-cart message.

#### Scenario: Cart replaced during a change
- **WHEN** the cart is replaced while a change waits or runs
- **THEN** the shopper sees “Your cart is no longer available. Please add your items again.” without success feedback or navigation

#### Scenario: Immediate error without add verification
- **WHEN** an edit, option change, removal or quantity change loses its response
- **THEN** the error appears immediately before the recovery pull

#### Scenario: Rejected form or quantity
- **WHEN** an add, edit or quantity change fails
- **THEN** the shopper sees the error once, the failed form stays open and a failed quantity returns to the confirmed number

#### Scenario: Remove or restore an upgrade
- **WHEN** a shopper removes or restores an option
- **THEN** success waits for the confirmed edit and totals processing and reports the existing upgrade event once
- **AND** a rejected edit restores the previous selection, shows the error and reports no upgrade event

#### Scenario: Option request receives a gateway page
- **WHEN** an option change receives an HTML 502 response
- **THEN** the shopper sees “Something went wrong. Please try again.” once without request details

#### Scenario: Extra charge replaces an alteration
- **WHEN** removal of the prior alteration fails
- **THEN** the page shows its existing purchase error without attempting the replacement add or navigating to the cart
