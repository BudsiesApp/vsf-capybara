# theme-render-cacheability Specification

## Purpose

Prevent temporary content failures in a server-rendered page from affecting later visitors.

## Requirements

### Requirement: Incomplete theme renders bypass the shared output cache

When a handled story or gift card options failure leaves a server-rendered page incomplete, the storefront MUST NOT store that response for later visitors. Healthy pages SHALL retain their existing cache eligibility.

#### Scenario: An embedded story fails
- **WHEN** a story request rejects but the rest of the page renders
- **THEN** the response is excluded from the output cache and a later request after recovery can show the story immediately

#### Scenario: Gift card options fail
- **WHEN** a server request renders the gift card constructor's existing failure state because the options lookup failed
- **THEN** the failure state is not cached and a later visitor can receive the available options

#### Scenario: Healthy render
- **WHEN** the story and gift card lookups on an otherwise cacheable page succeed
- **THEN** the page remains cacheable even after an earlier failed render
