# Tasks

## 1. Required quote data

- [ ] 1.1 Await required product and customer type loads in `BulkQuote.vue`, `KeychainQuote.vue` and `PillowQuote.vue`. Test entry and watched product changes with rejected and superseded requests, verifying only current failures reach the error page.
- [ ] 1.2 Sequence order lookup, matching sample selection and readiness in `BulkorderQuotation.vue`. Use deferred requests to test completion after mount, cached order information without its sample, an unrelated sample, hydration and a failed required load.
- [ ] 1.3 Inspect the forms and sample in a browser with the Bulk Orders UI app. Verify direct and in-site visits select the right sample, a required failure shows the existing error page and leaving before rejection keeps the newer destination.

## 2. Quotation form

- [ ] 2.1 In `o-bulkorder-quotation-form.vue`, load quotes independently of both optional stories. Extend its suite to verify either or both story failures leave quotes selectable, successful content remains, and only incomplete SSR responses receive the failure cache opt-out.
- [ ] 2.2 Apply the current-visit failure path to the required quote request. Test rejection before and after navigation away, then inspect the error page on quote failure and normal quote selection with a failed explanation in the browser.
