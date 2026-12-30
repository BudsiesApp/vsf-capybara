# Spec Delta

## Purpose

Let customers resume unfinished customizations through browser history and start fresh through a store link. These rules cover every new-product form that keeps data on reload: product pages, the Forevers and golf head cover creation wizards, and Forevers customize later. On customize later, each pet type counts as a separate form.

## ADDED Requirements

### Requirement: Browser navigation resumes the saved form

Leaving a creation wizard for another store page SHALL preserve its last saved product, step, answers and photos. Back, Forward, reload and opening the form address directly SHALL each restore the same saved entries for the form opened, including uploaded photos and wizard progress.

#### Scenario: Back to a pillow
- **WHEN** a customer uploads a photo, enters a pet name, chooses an accent color, visits another store page and presses Back
- **THEN** the pillow form shows that name, color and photo

#### Scenario: Back to a creation wizard
- **WHEN** a customer chooses a pet type, uploads a photo, enters a name on “Pet Info”, visits another store page and presses Back
- **THEN** the wizard resumes on “Pet Info” with the selected pet type, name and photo

#### Scenario: Forward to a form
- **WHEN** a customer presses Back from an unfinished product page or creation wizard to the previous store page and then Forward to the form
- **THEN** the form shows the same answers, selections and uploaded photos
- **AND** a wizard resumes on the step the customer left

#### Scenario: Reload or open the address directly
- **WHEN** a customer reloads an unfinished product page or creation wizard or opens its address directly in the same browser with a saved draft
- **THEN** the form resumes with its saved entries and progress

### Requirement: Store links start a fresh form

Following a store link from another page SHALL discard the destination form's earlier draft and open a fresh form with its usual defaults and any selections supplied by the link.

#### Scenario: Follow a link back to the same product
- **WHEN** a customer leaves an unfinished product page or creation wizard and uses a menu link, footer link or “Start customizing now!” button to return
- **THEN** the earlier answers, uploaded photos and progress are absent
- **AND** reloading the fresh form or revisiting an older entry with Back or Forward does not recover the discarded data

### Requirement: Forevers customize later keeps separate drafts by pet type

Forevers customize later SHALL open on Dog and apply the visit's restore or discard rule separately to each type opened during that visit.

#### Scenario: Resume a different type
- **WHEN** a customer with saved Cat or Other entries returns by Back, Forward, reload or direct address
- **THEN** Dog opens with its own saved entries if any
- **AND** the Cat or Other entries reappear when the customer selects that type again

#### Scenario: Follow a link and open only some types
- **WHEN** a customer with drafts for all three types follows a store link to customize later and selects Cat but never opens Other
- **THEN** Dog and Cat start fresh and their earlier drafts are discarded
- **AND** after a later reload, Back or Forward, selecting Other restores its untouched draft

### Requirement: A successful add to cart clears the draft

Adding a product to the cart successfully SHALL clear that product's saved form entries.

#### Scenario: Return after adding to cart
- **WHEN** a customer successfully adds the customized product to the cart and later returns to its new-product form with Back or Forward
- **THEN** the form does not restore the submitted answers, photos or progress
