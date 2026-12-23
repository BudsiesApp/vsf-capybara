# images-gallery-creation-content Specification

## Purpose

Let editors select which Images Gallery creation pages show a message and maintain shared copy once in Storyblok.

## Requirements

### Requirement: Show the current storefront’s Top block for the creation SKU

On every storefront using the standard Images Gallery creation introduction, the form SHALL display the content of `blocks/{sku}_creation_page_top` once after the Magento short description and before the price on desktop and mobile. The SKU SHALL be the current product’s exact SKU. Customers SHALL be able to configure the product and add it to the cart with or without Top content.

#### Scenario: Direct content belongs to the storefront
- **WHEN** a customer opens an Images Gallery creation page with a populated Top block
- **THEN** the form displays that storefront’s content in the specified position, even if another storefront uses the same SKU
- **AND** the Magento short description and Product Details remain available as before

#### Scenario: A product has no message
- **WHEN** the current SKU’s Top block is missing or has an empty body
- **THEN** the price follows the short description with the original spacing and no placeholder

#### Scenario: Navigation changes the SKU
- **WHEN** a customer switches from one product to another without reloading the storefront
- **THEN** only the destination SKU’s Top content can appear, including when the first product’s response arrives late
- **AND** no message appears if the destination has no Top content

### Requirement: Share messages through Block Reference

Editors SHALL be able to reference one Storyblok message from multiple SKU Top blocks and update all referencing pages by publishing the shared message once.

#### Scenario: Custom Pajamas references a shared message
- **WHEN** `blocks/customPajamas_bundle_creation_page_top` contains one Block Reference to “Gift Cards – Shipping Alternative” on Petsies
- **THEN** `/custom-pajamas/` shows the referenced message once between the short description and price

#### Scenario: An editor changes the shared message
- **WHEN** an editor republishes the message and normal Storyblok synchronization and cache refresh complete
- **THEN** fresh visits to all referencing pages show the revised message without edits to individual Top blocks or Magento descriptions
- **AND** pages without that reference remain unchanged

### Requirement: Preserve introductions owned by other flows

The form SHALL leave a supplied custom description in control of the entire introduction. It SHALL also leave existing order item customization unchanged.

#### Scenario: Forevers Customize Later supplies the introduction
- **WHEN** a customer opens `/forevers/customize-later/` or changes the pet type there, even if the selected SKU has its own Top block
- **THEN** the introduction matches `/forevers/create/` exactly once, with no additional SKU introduction

#### Scenario: A customer customizes an existing order item
- **WHEN** an existing order item opens in the Images Gallery form
- **THEN** the form adds no creation SKU Top block

### Requirement: Complete form readiness for the current stories

The form SHALL report readiness once for each current combination of product and rendered stories after Product Details and any active SKU Top block have finished loading and rendering. Missing, empty or failed Top content SHALL allow readiness to complete. The form SHALL exclude a suppressed Top block from readiness.

#### Scenario: Top and Product Details finish separately
- **WHEN** one of the two active stories finishes before the other
- **THEN** the form waits for the other story’s completion before reporting readiness once, including when Top has no content

#### Scenario: A page supplies its own description
- **WHEN** the page supplies a custom description and Product Details finishes
- **THEN** the form reports readiness without waiting for a SKU Top block and the page retains its own introduction readiness
