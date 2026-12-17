# Spec Delta

## Purpose

Let Petsies buyers request memorial gift suggestions while keeping control of the gift card balance and design.

## ADDED Requirements

### Requirement: Optional memorial question for every gift

The first question in step 1 SHALL be “Is this gift for someone who has lost a pet?” above “Already have a budget in mind?” on desktop and mobile. “Yes” and “No” SHALL be mutually exclusive, keyboard accessible, styled like the amount buttons and initially unselected. The question SHALL appear once in the same position for every product, preset and custom amount. No answer SHALL be required to continue or purchase.

#### Scenario: Skip the question
- **WHEN** a buyer proceeds without answering on any amount path
- **THEN** the buyer can personalize and submit an otherwise valid card with `budsies_gift_card_memorial_answer: "unanswered"`
- **AND** neither option is selected on returning to Build your gift

#### Scenario: Answer on one path and buy on another
- **WHEN** a buyer answers Yes, changes product or amount path, or uses Back or Edit from personalization
- **THEN** the question stays first with Yes selected, including for products without memorial upgrades
- **AND** the buyer can change to No; there is no separate clear control or extra line after Yes
- **AND** either submit action sends the latest answer as `yes` or `no` even if there are no selected upgrades

### Requirement: Memorial suggestions are optional estimate inputs

Only a calculated gift with Yes SHALL append eligible memorial upgrades to the existing list, with the same switch, image, price and description treatment and no separate section, heading or introduction. Buyers SHALL be able to combine them freely with each other and regular upgrades. Answering Yes SHALL never select an upgrade or change the estimate by itself. The page SHALL explain that upgrades help estimate the gift and the recipient can use the full balance on any product.

#### Scenario: Append only the current product's keepsakes
- **WHEN** a buyer answers Yes and browses the eligible products
- **THEN** every Forevers size ends with Weighted Plush, Memory Pocket, then Heartbeat Sound Insert, following the regular Sneak Peek and any eligible Toe Beans
- **AND** Huggables lists exactly Sneak Peek, Weighted Plush, Heartbeat Sound Insert in that order
- **AND** with No or no answer the same products show only their regular rows

#### Scenario: Offer keepsakes when the regular set is already on
- **GIVEN** a Forevers buyer enabled “Add our most popular upgrades” before answering
- **WHEN** the buyer chooses Yes
- **THEN** Memory Pocket and Heartbeat Sound Insert appear switched off, the existing selections and estimate stay the same, and the shortcut becomes unchecked
- **AND** the selected count and full set price per plush now use the expanded set

#### Scenario: Select a set and then remove one keepsake
- **WHEN** the buyer turns on the shortcut after Yes and then turns off Memory Pocket individually on Forevers
- **THEN** all eligible upgrades are initially selected once, then only Memory Pocket is removed and the shortcut becomes unchecked
- **AND** the breakdown, rounded gift value, mobile bar, preview, recap and submitted amount and upgrade codes follow the active selections

#### Scenario: Change the answer after selecting keepsakes
- **WHEN** the buyer switches to No after selecting memorial upgrades, including one hidden by a product change
- **THEN** memorial switches, prices, recap names and saved upgrade codes disappear and only regular upgrades count toward the shortcut and estimate
- **AND** regular preferences remain intact and choosing Yes again leaves every memorial switch off

#### Scenario: No eligible keepsakes or a chosen amount
- **WHEN** the buyer answers Yes for Golf Head Covers, a product without upgrades, a preset or Other amount
- **THEN** the question remains visible, Golf Head Covers keeps just Sneak Peek and no upgrade controls appear for a product without upgrades or a chosen amount
- **AND** a preset or valid custom amount stays exact with no upgrades or builder choices whatever the answer

### Requirement: Memorial designs first without a selection change

After Yes the picker SHALL put every marked design ahead of the others in stable order on all amount paths. No and unanswered SHALL use Magento order. The picker SHALL keep all designs and preserve both the initial default and any buyer selection by ID across answer changes.

#### Scenario: Reorder an interleaved list
- **GIVEN** the published order is A, B, C, D with B and D marked and A selected by default
- **WHEN** the buyer answers Yes
- **THEN** the picker shows B, D, A, C with A still selected
- **AND** after choosing C, going back and answering No, the picker shows A, B, C, D and both previews and the submitted card still use C
