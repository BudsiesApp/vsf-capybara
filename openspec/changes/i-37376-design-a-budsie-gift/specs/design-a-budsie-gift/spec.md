# Spec Delta

## Purpose

Let a buyer give one family a prepaid Budsie design experience, personalize the invitation for each child and buy the gift through the regular Budsies checkout.

## ADDED Requirements

### Requirement: Gift layout on the standard product page

Budsies.com SHALL show the custom gift layout only for `budsieDigitalGiftVoucher` at its standard product URL. It SHALL retain server rendering, product availability rules, metadata, canonical URL, product structured data, header, footer and product analytics.

#### Scenario: Direct visit
- **WHEN** a buyer opens `/p/budsieDigitalGiftVoucher/` for the available product
- **THEN** the server response contains the gift layout instead of the ordinary product details, description and related products
- **AND** the product metadata, canonical URL and structured data describe the voucher

#### Scenario: Product navigation and analytics
- **WHEN** a buyer navigates between an ordinary product and the voucher in either direction
- **THEN** the destination shows its own layout and emits the standard page-rendered signal once when that layout is ready
- **AND** editing the gift does not emit another page-rendered signal

#### Scenario: Unavailable product
- **WHEN** the voucher is missing, hidden or out of stock
- **THEN** the storefront follows the corresponding standard product behavior and prevents purchase

### Requirement: Gift explanation and reviews

On desktop and mobile the page SHALL present a Christmas introduction, “Personalize your gift”, four illustrated “HOW IT WORKS” sections, reviews and an expandable gift FAQ with a link back to the form. It SHALL use the campaign copy and illustrations and the existing reviews for the artwork-based Budsie.

The page SHALL use “Design-a-Budsie Gift” for the prepaid product, “Budsies Character Creator” for the guided character creation and drawing app, and “Budsies Character Creator Experience” for the full journey from the first idea to the finished Budsie.

#### Scenario: Buyer explores the experience
- **WHEN** a buyer reads the page on either screen size
- **THEN** the four sections explain how the child designs a Budsie online and the family follows it as it is made
- **AND** the reviews come from the artwork-based Budsie product rather than the voucher, store-wide testimonials or a static selection
- **AND** the buyer can open and close individual gift questions
- **AND** “When will the Budsie arrive?” explains that production starts after adult approval, shows the gift Budsie’s catalog estimate in weeks when available and allows extra time for shipping

### Requirement: Personalization for one family

The form SHALL collect a whole number of Budsies from 1 to 5, one nonblank first name per Budsie, a destination, a parent or guardian's name and email, the buyer's name and a delivery choice. The personal message SHALL be optional and limited to 240 characters. The buyer's email SHALL come from checkout only.

#### Scenario: Change the number of children
- **WHEN** the buyer increases the quantity from one to five and then reduces it to two
- **THEN** the form first requires five first names and then only the first two
- **AND** only those two names remain in the preview and purchase, with one shared recipient and delivery choice

#### Scenario: Invalid submission
- **WHEN** a buyer tries to add a gift with a missing required value, a blank required name, an invalid recipient email or an overlong message
- **THEN** the page identifies the fields to correct and adds nothing to the cart

#### Scenario: Optional message
- **WHEN** all required values are valid and the message is empty or contains exactly 240 characters
- **THEN** the buyer can add the gift without entering a buyer email on this page

### Requirement: Live invitation preview

The preview SHALL reflect the active children's names, recipient and message as the buyer types, preserve message line breaks, omit an empty message and never show a price. The delivery instructions SHALL name the recipient.

#### Scenario: Buyer revises the invitation
- **WHEN** the buyer enters two names, changes the recipient and types a two-line message
- **THEN** the preview shows both names, the updated recipient and both lines without a price
- **AND** the delivery instructions use the updated recipient's name
- **AND** clearing the message removes it from the preview

### Requirement: Destination pricing and import notice

The page SHALL offer United States, United Kingdom, Australia and Other International. The personalization section, summary and mobile sticky bar SHALL share one total: (current Magento base price including any applicable special price + selected fixed surcharge) × quantity. The form SHALL always explain that import fees or VAT may apply outside the US. The summary SHALL repeat the notice only for international destinations.

#### Scenario: Change quantity and destination
- **GIVEN** a base price of $139 and surcharges of $36 for the US and $62 for the UK
- **WHEN** the buyer changes from one US Budsie to two UK Budsies
- **THEN** every displayed total changes from $175 to $402 and the import notice appears
- **AND** changing back to the US removes the notice and shows $350

#### Scenario: Magento price update
- **WHEN** the storefront receives a revised base price or destination surcharge from Magento
- **THEN** the page uses the revised amount without a storefront release

### Requirement: Gift email delivery in the recipient's time zone

The form SHALL offer Christmas morning while available and “Pick another date”. It SHALL NOT offer immediate delivery. Both choices SHALL require a valid recipient time zone, default to the browser's zone and allow search by standard IANA name. The earliest selectable date SHALL be the later of December 25, 2026 and the first day whose 7:00 AM is still ahead in the selected zone. The form SHALL check eligibility on load, on zone change and at Add to Cart.

#### Scenario: Christmas morning is available
- **WHEN** a buyer starts a gift before 7:00 AM on December 25, 2026 in the browser's zone
- **THEN** Christmas morning is preselected for December 25 in that zone and “Right after checkout” is absent
- **AND** the date picker allows December 25 and later dates but earlier dates cannot be selected or submitted

#### Scenario: Christmas cutoff
- **GIVEN** it is at or after 7:00 AM on December 25, 2026 in the recipient's zone
- **WHEN** the page loads in that zone or the buyer switches to it with Christmas morning selected
- **THEN** Christmas morning is hidden and “Pick another date” is selected with an empty required date
- **AND** the buyer must choose an eligible date before adding the gift
- **AND** “Right after checkout” stays unavailable after Christmas and does not return automatically

#### Scenario: Same-day delivery after Christmas
- **WHEN** the buyer searches for and selects `America/New_York` at 6:59 AM there on December 26
- **THEN** December 26 is the earliest choice even if the browser is already past 7:00 AM
- **AND** at 7:00 AM in New York the earliest choice on the next eligibility check is December 27

#### Scenario: A selected send time has expired
- **WHEN** a zone change or either Add to Cart action finds that the selected date's 7:00 AM has arrived or passed, for Christmas morning or a manually chosen date
- **THEN** the form adds nothing, marks the delivery field and asks the buyer to choose a later date
- **AND** an expired Christmas preset is hidden and replaced by “Pick another date” with no date filled in
- **AND** no later date is chosen on the buyer's behalf

#### Scenario: Seasonal copy and delivery instructions
- **WHEN** the buyer chooses another date or Christmas morning is no longer available
- **THEN** the hero, price strip and four “The gift” sections retain their Christmas copy
- **AND** the form subheading and delivery instructions refer to Christmas morning only when the preset is selected

#### Scenario: New gifts always carry a schedule
- **WHEN** the buyer adds a valid gift using either delivery choice
- **THEN** the storefront sends the scheduled delivery mode, the chosen calendar date and the recipient's time zone to Magento

### Requirement: Mobile purchase action

The mobile page SHALL keep the current total and Add to Cart action available in a sticky bar. Both purchase actions SHALL validate and submit the same gift.

#### Scenario: Incomplete gift on mobile
- **WHEN** the buyer taps the sticky action with incomplete or invalid details
- **THEN** the first field requiring correction is brought into view and the cart is unchanged

#### Scenario: Complete gift on mobile
- **WHEN** the buyer taps the sticky action with a valid gift
- **THEN** the gift is added exactly as for the main Add to Cart action

### Requirement: One regular cart line per distinct gift

A valid submission SHALL add one voucher line to the regular cart with the number of Budsies as its quantity and the gift details as Magento custom options. Different configurations SHALL remain separate through cart reload and checkout. After synchronization an identical submission MUST NOT increase an existing gift's quantity.

#### Scenario: Multiple gifts for different families
- **WHEN** the buyer adds two gifts for different recipients and reloads the cart
- **THEN** each gift retains its own quantity, price and options on a separate line
- **AND** removing one gift leaves the other intact

#### Scenario: Same gift added again
- **WHEN** a buyer submits the same voucher options as an existing gift
- **THEN** the buyer sees Magento's message that the gift is already in the cart or must be removed and added again to change it
- **AND** after synchronization only the original gift remains with its original quantity and options

### Requirement: Read-only gift summary

The detailed cart and checkout summaries SHALL display each gift's child names, recipient name and email, destination, delivery timing, quantity and line price as readable gift details. The cart SHALL allow removal but no quantity or option edits for a voucher.

#### Scenario: Review a new gift alongside a previously saved immediate gift
- **WHEN** the buyer reviews a scheduled gift and an immediate gift saved before the restriction in the cart, checkout summary or final review on desktop or mobile
- **THEN** each shows its own details, with the selected calendar date and time zone for scheduled delivery and “Right after checkout” for the saved immediate gift
- **AND** the voucher has no quantity selector or editable options and ordinary items retain their existing controls

### Requirement: Cart shipping estimate follows checkout

The Budsies detailed cart SHALL show “Estimated Shipping & Handling” exactly when the cart is nonempty and checkout requires a shipping address and method. The page-rendered signal SHALL wait for the estimate only when the block is displayed.

#### Scenario: Empty or virtual-only cart
- **WHEN** the cart is empty or contains only virtual items, such as Design-a-Budsie Gifts, e-gift cards or a combination of the two
- **THEN** the estimate is absent and the loaded cart can signal readiness without waiting for it

#### Scenario: Physical or mixed cart
- **WHEN** the cart contains at least one physical item, with or without virtual items
- **THEN** the cart displays the estimate and waits for the block to finish rendering before signaling readiness
- **AND** removing the last physical item hides the estimate and removes that wait without a reload

### Requirement: Order retains gift instructions

Regular checkout SHALL preserve each gift's quantity and all submitted gift options on its Magento order item. The destination surcharge SHALL be part of the virtual voucher price and the voucher SHALL require no physical shipment at purchase.

#### Scenario: Place a scheduled voucher order
- **WHEN** the buyer completes checkout for a gift with multiple children and a personal message
- **THEN** the order item retains the quantity, ordered child names, destination, recipient name and email, buyer name, message, scheduled delivery mode, chosen date and time zone
- **AND** the buyer email comes from checkout and the voucher incurs no separate shipping charge
