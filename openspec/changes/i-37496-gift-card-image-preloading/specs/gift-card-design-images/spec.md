# Spec Delta

## Purpose

Keep the Petsies and Budsies gift card constructors responsive by loading design images while buyers make their Step 1 choices and reusing them across both steps.

## ADDED Requirements

### Requirement: Load design images during Step 1

The constructor SHALL preserve the initial view, the selected preview's normal loading priority and the time until Step 1 is usable. Once Step 1 is interactive and the assigned designs are available, it SHALL preload every picker thumbnail and remaining preview background at low priority on every connection, including when data saver is enabled. Petsies SHALL request the first memorial preview no later than the first thumbnail.

#### Scenario: First visit to either brand
- **WHEN** a buyer opens the constructor with an empty browser cache
- **THEN** the first view and Step 1 controls do not wait for background requests or compete with them during initial rendering
- **AND** without waiting for a click, Petsies requests the first memorial preview before or with the thumbnails, and Budsies starts with the thumbnails
- **AND** both brands then request the remaining preview backgrounds
- **AND** this background work requests no other page imagery

#### Scenario: Late catalog on a slow connection with data saver
- **WHEN** the designs become available after Step 1 mounts on a slow connection with data saver enabled
- **THEN** the constructor still starts background loading for the full set of assigned designs

### Requirement: Ready designs and immediate navigation

After the usual time spent choosing a gift in Step 1, the Step 2 picker SHALL display the selected live preview and every thumbnail without a visible image-loading gap. Selecting any design SHALL show its background immediately. Outstanding image loads SHALL never delay a valid transition or introduce a loading indicator.

#### Scenario: Open the picker and change designs
- **WHEN** a buyer completes Step 1 at a normal pace and presses Next on either brand
- **THEN** the picker opens with the selected background and all thumbnails already visible
- **AND** choosing any other thumbnail immediately shows its background in the live preview

#### Scenario: Advance before the images finish
- **WHEN** a buyer presses Next with a valid gift while some design images are still loading
- **THEN** Step 2 opens immediately with usable controls and no image-loading indicator
- **AND** the outstanding images appear as they finish loading

#### Scenario: Answer Yes as the first action on Petsies
- **GIVEN** the Step 1 summary shows the default design and the first memorial design differs from it
- **WHEN** the buyer clicks Yes as their first action in Step 1
- **THEN** the Step 1 summary immediately shows the first memorial background
- **AND** the separate Step 2 preview shows that same background without a loading gap when the picker opens

### Requirement: Reuse the displayed image variants

For a fixed display density and normal browser caching, each distinct resized design image SHALL download only once per page visit. The constructor SHALL load exactly the thumbnail and browser-selected preview variant used by each design, preserving the brand's existing sizes and proportions.

#### Scenario: Revisit a design on a high-density screen
- **WHEN** the browser selects the 2x preview for a 580 × 387 design and the buyer switches designs and moves between steps
- **THEN** both background layers in both steps share one 1160 × 774 download for that design
- **AND** the constructor does not also download its 580 × 387 preview or fetch its thumbnail again

#### Scenario: Standard density and a wide card
- **WHEN** the browser selects the 1x preview for a 580 × 259 Petsies design
- **THEN** the picker reuses the 256 × 114 thumbnail and the live preview uses only the 580 × 259 background, with no 2x download
