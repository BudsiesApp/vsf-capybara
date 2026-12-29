# Proposal

## Why

Bulk Orders can try to select a sample before its product arrives. Failed lookups can also leave quote forms waiting or prevent usable quotes from appearing when explanatory text is unavailable.

## What Changes

- Show the existing error page for failed required lookups only while the affected visit is current.
- Keep all three browser quote forms usable without the optional customer type choices when that request fails.
- Select the sample for the requested order after its data is ready, including when order information is already available.
- Let quotes load independently of the two explanatory stories and keep incomplete server renders out of the cache.

## Capabilities

### New Capabilities

- `bulkorder-quote-loading`: Quote form readiness, sample selection and optional story failures.

### Modified Capabilities

None.

## Impact

The Bulk Orders theme owns `BulkQuote`, `KeychainQuote`, `PillowQuote`, `BulkorderQuotation` and `o-bulkorder-quotation-form`. Existing store actions, quote submission, pricing and cart contracts remain unchanged.
