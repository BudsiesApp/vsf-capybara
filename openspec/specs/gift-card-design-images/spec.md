# gift-card-design-images Specification

## Purpose

Keep the Petsies and Budsies gift card constructors responsive by loading the initial designs promptly and reusing their images throughout the purchase.

## Requirements

### Requirement: Load design images during Step 1

Personalize SHALL display the selected preview and design picker on arrival, loading visible thumbnails on demand. Only after document load and design availability SHALL the constructor preload the remaining images in one low-priority batch, including with data saver enabled. The selected preview retains priority. Petsies SHALL prioritize the first memorial background within that batch.

#### Scenario: First visit to either brand
- **WHEN** a buyer opens the constructor with an empty browser cache
- **THEN** the selected preview and visible thumbnails can load while the initial document and its eager hero image are loading; speculative requests wait
- **AND** once the page has loaded, without waiting for a click, Petsies starts the batch with the first memorial preview and Budsies starts with thumbnails
- **AND** both brands issue the other preview requests in the same batch without waiting for any responses
- **AND** this background work requests no other page imagery

#### Scenario: Late catalog on a slow connection with data saver
- **WHEN** the designs become available after the document has already loaded on a slow connection with data saver enabled
- **THEN** the constructor still schedules one batch for the full set of assigned designs without waiting for another page load

### Requirement: Ready designs and immediate navigation

The picker SHALL accept a design choice as soon as the controls are available on Personalize. An already loaded background SHALL appear immediately. Outstanding loads SHALL never delay a valid transition or introduce a loading indicator.

#### Scenario: Open the picker and change designs
- **WHEN** a buyer selects a thumbnail on either brand before choosing an amount
- **THEN** the live preview uses that design, requesting its background immediately if still needed
- **AND** the same design remains visible through Amount and Delivery

#### Scenario: Advance before the images finish
- **WHEN** a buyer presses Next with both names and a selected design while some design images are still loading
- **THEN** Amount opens immediately with usable controls and no image-loading indicator
- **AND** the outstanding images appear as they finish loading

#### Scenario: Answer Yes as the first action on Petsies
- **GIVEN** the page has finished loading and the first memorial preview has loaded in the background
- **AND** Personalize shows the default design and the first memorial design differs from it
- **WHEN** the buyer checks “Show memorial-friendly designs first” as their first action in Personalize
- **THEN** Personalize immediately shows the first memorial background
- **AND** the compact Amount preview reuses that background without a loading gap

#### Scenario: Answer Yes before the memorial preview is ready
- **WHEN** a Petsies buyer checks the memorial checkbox before the page finishes loading or before the first memorial preview is ready
- **THEN** the checkbox becomes checked immediately and loads the memorial background on demand, reusing any request in progress
- **AND** the buyer can open Amount with both names without waiting for the image

#### Scenario: Clear the checkbox during a background request
- **WHEN** a buyer unchecks the memorial preference before its background finishes loading
- **THEN** the picker restores Magento order with the first design selected unless the buyer made a manual selection
- **AND** completing the earlier request does not override the current preview

### Requirement: Reuse the displayed image variants

For a fixed display density and normal browser caching, each distinct resized design image SHALL download only once per page visit. On both Petsies and Budsies, the constructor SHALL load only the thumbnail and browser-selected preview variant used by each design. Both images SHALL preserve that design's proportions.

#### Scenario: Revisit a design on a high-density screen
- **WHEN** the browser selects the 2x preview for a 580 × 387 design and the buyer switches designs and moves between steps
- **THEN** the inline and enlarged previews across all steps share one 1160 × 774 download for that design
- **AND** the constructor does not also download its 580 × 387 preview or fetch its thumbnail again

#### Scenario: Standard density and a wide card
- **WHEN** the browser selects the 1x preview for a 580 × 259 design on either storefront
- **THEN** the picker reuses the 256 × 114 thumbnail and the live preview uses only the 580 × 259 background, with no 2x download
