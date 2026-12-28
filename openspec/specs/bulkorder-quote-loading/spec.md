# bulkorder-quote-loading Specification

## Purpose

Load the matching Bulk Orders quote form and sample even when optional explanations are unavailable.

## Requirements

### Requirement: Required quote failures end loading

The bulk, keychain and pillow quote forms and the sample quotation page SHALL show the existing error page when required product, order information or quote lookups fail for the current visit. A superseded request MUST NOT redirect the customer.

#### Scenario: An entry form cannot load its prerequisites
- **WHEN** the required product request fails on entry or after a product change
- **THEN** the existing error page replaces the waiting form

#### Scenario: A sample or quote cannot load
- **WHEN** required order information, sample product or quotes fail to load
- **THEN** the existing error page appears instead of a blank or loading quotation

#### Scenario: Another destination takes over
- **WHEN** a required lookup fails after the customer switches quote product or order, or leaves the page while the next address is still resolving
- **THEN** the newer destination remains in control of navigation

#### Scenario: A quote product arrives late
- **WHEN** a quote form's product loads after the customer has moved to a sample quotation or another quote product
- **THEN** the newer page keeps its product and stays open

### Requirement: Customer type choices are optional in the browser

The browser SHALL open the bulk, keychain and pillow quote forms once their product is ready, independently of the optional customer type request.

#### Scenario: The customer type service fails
- **WHEN** the product loads but the customer type request rejects
- **THEN** the form opens without those choices and the customer can submit a quote request without answering the optional question

### Requirement: Sample selection waits for the matching product

The quotation page SHALL open with the sample matching the requested order on direct and in-site visits, regardless of whether the order information was already available.

#### Scenario: In-site load completes after mount
- **WHEN** the quotation page mounts before its order or product lookup completes
- **THEN** the matching sample is selected as soon as both are available and the form opens without a reload

#### Scenario: Order information is already available
- **WHEN** the order is known but its sample is missing or another sample is selected
- **THEN** the page obtains the matching sample and displays the requested order's form without showing the previous sample

### Requirement: Explanatory stories are optional

A failure of the production time story, the additional information story or both SHALL leave quotes available. A server render missing a story because of a failure MUST NOT enter the shared page cache.

#### Scenario: One or both stories fail
- **WHEN** quotes load successfully but an explanatory story request rejects in the browser or during server rendering
- **THEN** the customer can choose a quote, any successful story remains visible and the missing explanation is omitted
- **AND** an incomplete server response is excluded from the cache while healthy renders keep their cache policy
