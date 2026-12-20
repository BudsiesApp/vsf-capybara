# gift-card-design-images Specification

## Purpose

Keep the Petsies and Budsies gift card constructors responsive by loading design images while buyers make their Step 1 choices and reusing them across both steps.

## Requirements

### Requirement: Load design images during Step 1

The constructor SHALL preserve the initial view, selected preview priority and Step 1 interactivity. Only after the document has loaded, Step 1 is usable and designs are available SHALL it preload all assigned thumbnails and preview backgrounds in one low-priority batch on every connection, including with data saver enabled. Petsies SHALL request the first memorial preview no later than the first thumbnail.

#### Scenario: First visit to either brand
- **WHEN** a buyer opens the constructor with an empty browser cache
- **THEN** the initial preview loads normally and no speculative design requests start while the initial document and its eager hero image are loading
- **AND** once the page has loaded, without waiting for a click, Petsies requests the first memorial preview before or with the thumbnails, and Budsies starts with the thumbnails
- **AND** both brands issue the other preview requests in the same batch without waiting for any responses
- **AND** this background work requests no other page imagery

#### Scenario: Late catalog on a slow connection with data saver
- **WHEN** the designs become available after the document has already loaded on a slow connection with data saver enabled
- **THEN** the constructor still schedules one batch for the full set of assigned designs without waiting for another page load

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
- **GIVEN** the page has finished loading and the first memorial preview has loaded in the background
- **AND** the Step 1 summary shows the default design and the first memorial design differs from it
- **WHEN** the buyer clicks Yes as their first action in Step 1
- **THEN** the Step 1 summary immediately shows the first memorial background
- **AND** the separate Step 2 preview shows that same background without a loading gap when the picker opens

#### Scenario: Answer Yes before the memorial preview is ready
- **WHEN** a Petsies buyer clicks Yes as their first action before the page finishes loading or before the first memorial preview is ready
- **THEN** the constructor accepts Yes immediately and loads the memorial background on demand, reusing any request in progress
- **AND** the buyer can open Step 2 with a valid gift without waiting for the image

### Requirement: Reuse the displayed image variants

For a fixed display density and normal browser caching, each distinct resized design image SHALL download only once per page visit. On both Petsies and Budsies, the constructor SHALL load only the thumbnail and browser-selected preview variant used by each design. Both images SHALL preserve that design's proportions.

#### Scenario: Revisit a design on a high-density screen
- **WHEN** the browser selects the 2x preview for a 580 × 387 design and the buyer switches designs and moves between steps
- **THEN** both background layers in both steps share one 1160 × 774 download for that design
- **AND** the constructor does not also download its 580 × 387 preview or fetch its thumbnail again

#### Scenario: Standard density and a wide card
- **WHEN** the browser selects the 1x preview for a 580 × 259 design on either storefront
- **THEN** the picker reuses the 256 × 114 thumbnail and the live preview uses only the 580 × 259 background, with no 2x download
