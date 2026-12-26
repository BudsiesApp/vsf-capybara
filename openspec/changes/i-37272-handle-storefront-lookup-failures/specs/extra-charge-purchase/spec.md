# Spec Delta

## Purpose

Distinguish incorrect extra-charge links from temporary failures while preparing a purchase.

## ADDED Requirements

### Requirement: Extra-charge failure feedback reflects the lookup result

The page SHALL reserve its incorrect-link message for invalid details or a confirmed absent product. A failed product or rush-service lookup SHALL end loading with “Something went wrong. Please try again.” on the same link, with no cart changes or automatic retry.

#### Scenario: An extra charge cannot be loaded
- **WHEN** a required service lookup rejects
- **THEN** the general error appears on the original URL and reloading the page can try the link again

#### Scenario: The link is invalid
- **WHEN** the link has incorrect details or the completed lookup confirms the product is absent
- **THEN** the existing incorrect-link message appears
