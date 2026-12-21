# Tasks

## 1. Education cart and checkout

- [ ] 1.1 In `components/molecules/m-gift-card-details.vue`, omit the separator and shipping phrase in both modes only when `coverage.includeShippingAndTax === false`. Preserve the quantity, product, existing upgrade display and all other details.
- [ ] 1.2 Extend and run `m-gift-card-details.spec.ts` with the matching app. Use the existing two-Budsies fixture with Canada retained and charges excluded. Check cart and checkout against the [coverage scenarios](specs/education-gift-card-coverage/spec.md), keeping the four-argument fixture for legacy coverage. No additional browser inspection is needed.
