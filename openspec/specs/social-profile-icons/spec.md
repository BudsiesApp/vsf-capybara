# social-profile-icons Specification

## Purpose

Help visitors identify a brand's social links by sight or with a screen reader in footers and Storyblok Social Profiles blocks.

## Requirements

### Requirement: LinkedIn follows the selected icon set

The theme SHALL show each supplied `linkedin` profile in its supplied position with a decorative LinkedIn mark matching the size, color and visual style of the selected icon set. Desktop and mobile footers and existing Social Profiles blocks SHALL retain their placement and styling for all other networks.

#### Scenario: Plain icons
- **WHEN** a Budsies or Budsies Education footer or a Plain block includes LinkedIn
- **THEN** the LinkedIn mark appears without a ring at the same icon size and color as its neighbors

#### Scenario: Circled icons
- **WHEN** a Stuffed Animal Pros, Petsies or Waggables footer or a Circled block includes LinkedIn
- **THEN** the LinkedIn mark is centered in a matching ring using the placement's icon size and color
- **AND** the block shows the full ring

### Requirement: LinkedIn link names reflect count visibility

The LinkedIn link SHALL use the supplied destination. Its translated accessible name SHALL include the brand, “LinkedIn” and the new-tab announcement, with the displayed count and the word “followers” only when a count is shown.

#### Scenario: Link without a count
- **WHEN** the theme receives a LinkedIn profile without a visible count
- **THEN** the link has no count or person icon and its name omits the count and noun

#### Scenario: A count is displayed later
- **WHEN** the theme receives a LinkedIn profile with a formatted count of `1.2K`
- **THEN** the link shows `1.2K` with the usual person icon and the English accessible name includes `1.2K followers`
