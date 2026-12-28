# petsies-memorial-gifts Specification

## Purpose

Define the Petsies theme's accessible answer controls and keepsake row presentation. The storefront app's `gift-card-constructor` owns the page behavior.

## Requirements

### Requirement: Accessible answer chips

The theme SHALL present the two answers as one radio group labeled by the question on desktop and mobile. The labels SHALL use the amount-button appearance with visible, distinct selection and keyboard focus states.

#### Scenario: Use the keyboard
- **WHEN** a buyer tabs to the group and moves between the answers with the arrow keys
- **THEN** the focused chip has a visible focus ring and only the checked answer has the selected appearance
- **AND** the group's accessible name is the visible question

### Requirement: Keepsake row presentation

The theme SHALL use the ordinary upgrade row layout for keepsakes, with no separate section, heading, introduction or extra line by the question. Each description SHALL describe the keepsake without promising a particular closure or insert shape.

#### Scenario: Read the keepsake descriptions
- **WHEN** the buyer sees both keepsake rows on desktop or mobile
- **THEN** Memory Pocket reads “A small pocket sewn into their plush to hold a keepsake.”
- **AND** Heartbeat Sound Insert reads “A sound insert that gives their plush a gentle heartbeat.”
