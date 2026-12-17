# Spec Delta

## Purpose

Help buyers discover the prepaid design experience and handmade Budsie, see the price, personalize an invitation for one family and buy the gift through the regular Budsies checkout.

## ADDED Requirements

### Requirement: Christmas gift landing page

Budsies.com SHALL introduce the Design-a-Budsie Gift at `/design-a-budsie-gift/` with “The Most Creative Holiday Gift for Kiddos this Christmas!” and a browsable gallery. The offer SHALL explain that the prepaid gift includes a personalized email invitation for a grown-up, guided character creation and drawing in the Budsies Character Creator and a real Budsie handmade from the child's design.

#### Scenario: Explore the offer on desktop
- **WHEN** a buyer opens the landing page directly
- **THEN** the server renders the Christmas headline, gift facts, US gift total and a prominent “Personalize Your Gift” link to the right of the gallery, following `/budsies-services/`
- **AND** a standalone green header shows the product name centered among the Christmas lights, gift, tree and snowflakes, followed by 32 px of white space above the offer
- **AND** the gallery opens on a child with the original drawing and finished Budsie, with thumbnails for browsing the gift experience
- **AND** the headline and facts have 24 px between them; facts and the first offer have 32 px between them, with 12 px between facts and 20 px between each offer's price block and action, and between the first action and rating
- **AND** “How it works” starts 64 px below the top block
- **AND** the page shows “How it works” below the offer, then reviews, the gift FAQ and another “Personalize Your Gift” link, without a purchase form

#### Scenario: Explore the offer on mobile
- **WHEN** a buyer opens the landing page on a narrow screen
- **THEN** the product name appears in the standalone Christmas header, followed by 20 px of white space, the centered Christmas headline and the gallery spanning the full content width with its thumbnails underneath
- **AND** the prepaid gift facts follow the gallery, with the price, explanation and personalization link kept together even when reaching them requires scrolling
- **AND** the facts and first offer have 24 px between them, with 8 px between facts and 16 px between each offer's price block and action, and between the first action and rating
- **AND** “How it works” starts 40 px below the top block

#### Scenario: Ready to personalize
- **WHEN** the buyer follows either “Personalize Your Gift” link on desktop or mobile
- **THEN** `/p/budsieDigitalGiftVoucher/` opens directly at personalization

### Requirement: Full gift price and recipient coverage

The landing page SHALL show the full total for one gift with US delivery and the current base price of the handmade Budsie, including any applicable special price, in the active currency at both personalization links. It SHALL explain that the gift covers shipping and applicable sales tax on the finished Budsie for the recipient, that the digital invitation and Character Creator are included at no extra cost, and that international totals appear during personalization.

#### Scenario: Read the price at either action
- **GIVEN** a current voucher price of $139 and a US surcharge of $36
- **WHEN** a buyer sees either offer on desktop or mobile in US dollars
- **THEN** the buyer sees a bold “$175.00” labeled “total for US delivery” and “Handmade Budsie: $139.00” below it
- **AND** the included digital experience and destination explanation appear below the amount, above “Personalize Your Gift”

#### Scenario: The default destination is not the least expensive
- **GIVEN** a $190 regular price, a current special price of $140 and surcharges of $63 for the UK, $45 for Australia, $28 for Other International and $36 for the US
- **WHEN** a buyer views the offer in US dollars and proceeds to the form
- **THEN** both landing offers and the form show $176.00 for one US Budsie, including the $140.00 base price
- **AND** selecting Other International for one Budsie shows $168.00 on the form

#### Scenario: The US surcharge changes
- **GIVEN** a current voucher price of $140 and a US surcharge of $36
- **WHEN** the catalog changes the US surcharge to $20
- **THEN** both landing offers and the form show a $160.00 US total and the base price stays at $140.00

### Requirement: Gift story, reviews and questions

The landing page SHALL retain the four illustrated Christmas story sections and video under “How it works”, followed by reviews for Budsies made from drawings and an expandable gift FAQ. It SHALL distinguish the scheduled invitation from the later delivery of the handmade Budsie. “Budsies Character Creator Experience” SHALL refer to the full journey from the first idea to the finished Budsie.

#### Scenario: Follow the journey
- **WHEN** a buyer visits `/design-a-budsie-gift/#how-it-works` on desktop or mobile
- **THEN** the “How it works” heading comes into view and the buyer can play the video
- **AND** the story shows the grown-up opening the emailed invitation with the child, the child designing and drawing, the grown-up approving, the family following workshop progress and the finished Budsie arriving home

#### Scenario: Check whose reviews these are
- **WHEN** a buyer sees the rating near the first action or reads the reviews after the story
- **THEN** both identify Budsies made from drawings and use that product's reviews rather than voucher reviews, store-wide testimonials or a static score
- **AND** the attribution below the first personalization link takes the buyer to the reviews on this page

#### Scenario: Check what is included and when it arrives
- **WHEN** a buyer expands and closes individual gift questions
- **THEN** the answers cover what is prepaid, who receives the invitation and when, and how a child can start without drawing experience or upload a drawing
- **AND** the arrival answer measures production from adult approval, shows the gift Budsie’s catalog estimate in weeks when available and allows extra time for shipping
- **AND** without an estimate it still explains approval and shipping without quoting a duration

### Requirement: Gift layout on the standard product page

Budsies.com SHALL show the custom gift layout only for `budsieDigitalGiftVoucher` at its standard product URL. It SHALL retain server rendering, product availability rules, metadata, canonical URL, product structured data, header, footer and product analytics.

#### Scenario: Direct visit
- **WHEN** a buyer opens `/p/budsieDigitalGiftVoucher/` for the available product
- **THEN** on desktop and mobile the server response starts the gift layout with the compact centered title “Personalize Your Design-a-Budsie Gift”, short introduction, “See how it works” and the first form controls instead of ordinary product details, description and related products
- **AND** the gift preview and summary appear beside the fields on desktop and after the fields on mobile, with the price per Budsie above the gift total
- **AND** the title and introduction appear in a compact green Christmas banner, with the full gift and tree visible where illustrated and the personalization form on white below
- **AND** the product page omits the promotion banner, campaign hero, illustrated story, reviews and general FAQ; the initial gift preview is the only video entry point on this page
- **AND** the product metadata, canonical URL and structured data describe the voucher

#### Scenario: Product navigation and analytics
- **WHEN** a buyer navigates between an ordinary product and the voucher in either direction
- **THEN** the destination shows its own layout and emits the standard page-rendered signal once when that layout is ready
- **AND** editing the gift does not emit another page-rendered signal

#### Scenario: Unavailable product
- **WHEN** the voucher is missing, hidden or out of stock
- **THEN** the storefront follows the corresponding standard product behavior and prevents purchase

### Requirement: Consult the story during personalization

“See how it works” SHALL open the landing page at “How it works” in a clearly indicated new tab, leaving the in-progress gift in the original tab. The link SHALL NOT carry personal details or save a draft for a later visit.

#### Scenario: Return to an unfinished gift
- **GIVEN** the buyer has entered names, contact details, a message, a destination and a schedule
- **WHEN** the buyer follows “See how it works” and returns to the original tab
- **THEN** the same form values, preview and total are present without submitting the gift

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

On desktop and mobile, the wrapped gift in the initial “Gift preview” SHALL open the same video as “How it works” without leaving or submitting the form. The personalized invitation SHALL replace the wrapped gift, reflect the active children's names, recipient and message as the buyer types, preserve message line breaks, omit an empty message and never show a price. The delivery instructions SHALL name the recipient.

#### Scenario: Watch the video from the wrapped gift
- **GIVEN** the buyer has selected a destination and entered a recipient but the preview still shows “Tap the box to open it”
- **WHEN** the buyer taps, clicks or uses the keyboard to activate the wrapped gift
- **THEN** the Character Creator video opens in a dialog over the product page without triggering validation or adding to the cart
- **AND** closing the dialog stops playback and returns the buyer to the same form with its entries, total and preview intact

#### Scenario: Personalize the preview
- **WHEN** the buyer enters a child's name, a sender name or a nonblank message
- **THEN** the live invitation replaces the wrapped gift and its video control
- **AND** clearing those personalization fields restores the playable wrapped gift

#### Scenario: Buyer revises the invitation
- **WHEN** the buyer enters two names, changes the recipient and types a two-line message
- **THEN** the preview shows both names, the updated recipient and both lines without a price
- **AND** the delivery instructions use the updated recipient's name
- **AND** clearing the message removes it from the preview

### Requirement: Destination pricing and import notice

The form SHALL offer United States, United Kingdom, Australia and Other International. The summary and mobile sticky bar SHALL share one exact total: (current Magento price including any applicable special price + selected fixed surcharge) × quantity. No duplicate price SHALL appear beneath the quantity selector. The form and summary SHALL show the import fees and VAT notice only for destinations outside the US.

#### Scenario: Review the purchase before adding it
- **WHEN** the buyer checks the purchase controls
- **THEN** the summary shows quantity, destination, the Budsie subtotal, included digital experience, shipping, tax coverage and rounding, and gift total
- **AND** it explains that actual tax depends on the later shipping address. Other International shows rounding alone because its tax allowance is zero
- **AND** the form explains that the grown-up receives the scheduled email and supplies the shipping address later, and that production and shipping follow approval

#### Scenario: Change quantity and destination
- **GIVEN** a base price of $139 and surcharges of $36 for the US and $62 for the UK
- **WHEN** the buyer changes from one US Budsie to two UK Budsies
- **THEN** every displayed total changes from $175 to $402 and the import notice appears
- **AND** the breakdown changes from $139 + $15.95 shipping + $20.05 tax coverage and rounding to $278 + $55.90 shipping + $68.10 tax coverage and rounding
- **AND** changing back to the US removes the notice and shows $350

#### Scenario: Magento price update
- **WHEN** the storefront receives a revised base price or destination surcharge from Magento
- **THEN** both landing offers reflect the current base price plus the US surcharge and the product page total reflects the selected surcharge without a storefront release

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
- **THEN** the landing page retains its Christmas headline and illustrated story
- **AND** the form subheading and delivery instructions refer to Christmas morning only when the preset is selected

#### Scenario: New gifts always carry a schedule
- **WHEN** the buyer adds a valid gift using either delivery choice
- **THEN** the storefront sends the scheduled delivery mode, the chosen calendar date and the recipient's time zone to Magento

### Requirement: Mobile purchase action

The mobile product page SHALL keep the current total and Add to Cart action available in a sticky bar. Both purchase actions SHALL validate and submit the same gift.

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
