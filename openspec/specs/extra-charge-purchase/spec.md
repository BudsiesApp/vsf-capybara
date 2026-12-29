# extra-charge-purchase Specification

## Purpose

Distinguish incorrect extra-charge links from temporary failures while preparing a purchase.

## Requirements

### Requirement: Extra-charge failure feedback reflects the lookup result

The page SHALL reserve its incorrect-link message for invalid details or a confirmed absent product. A failed product or rush-service lookup SHALL end loading with “Something went wrong. Please try again.” on the same link, with no cart changes or automatic retry.

#### Scenario: An extra charge cannot be loaded
- **WHEN** a required service lookup rejects
- **THEN** the general error appears on the original URL and reloading the page can try the link again

#### Scenario: The link is invalid
- **WHEN** the link has incorrect details or the completed lookup confirms the product is absent
- **THEN** the existing incorrect-link message appears

### Requirement: A repeated extra-charge link leaves one charge

Opening the same or a revised extra-charge link again SHALL leave one charge for that plushie and product, with the quantity and selections of the opened link.

#### Scenario: The cart has an upgrade for the same plushie
- **WHEN** the customer opens the link, or edits the upgrade in the order history afterwards
- **THEN** the charge and the upgrade stay separate lines, and each change affects only its own product

#### Scenario: The existing charge has no product details
- **WHEN** the customer opens the same or a revised link while the cart shows the existing charge without product details
- **THEN** the opened link's charge replaces it
