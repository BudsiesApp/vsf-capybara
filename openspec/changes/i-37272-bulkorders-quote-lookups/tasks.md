# Tasks

## 1. Required quote data

- [x] 1.1 In `BulkQuote.vue`, `KeychainQuote.vue` and `PillowQuote.vue`, require only the product in the browser. Log optional customer type failures separately. Test that each form opens with a pending or failed customer type request and permits an empty answer. Verify only current product failures redirect, using `beforeRouteLeave` and SKU checks on entry and watched changes. Preserve SSR loading.
- [x] 1.2 Sequence order lookup, matching sample selection and readiness in `BulkorderQuotation.vue`. Use deferred requests to test completion after mount, cached order information without its sample, an unrelated sample, hydration and a failed required load.
- [x] 1.3 Inspect the forms and sample in a browser with the Bulk Orders UI app. Verify direct and in-site visits select the right sample, customer type failure leaves the form usable, a required failure shows the existing error page and leaving before rejection keeps the newer destination.

## 2. Quotation form

- [x] 2.1 In `o-bulkorder-quotation-form.vue`, load quotes independently of both optional stories. Extend its suite to verify either or both story failures leave quotes selectable, successful content remains, and only incomplete SSR responses receive the failure cache opt-out.
- [x] 2.2 Route child quote failures through the parent page's `beforeRouteLeave` flag and requested order ID check. Test a current rejection, an order switch and a late rejection while the next URL is still resolving. Inspect the error page on quote failure and normal quote selection with a failed explanation in the browser.
