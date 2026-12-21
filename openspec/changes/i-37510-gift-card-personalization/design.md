# Design

## Context

The Education cart, order sidebar and review use `components/molecules/m-gift-card-details.vue`. The shared app supplies coverage from saved Budsies choices. The component currently appends a shipping phrase to every product.

## Goals / Non-Goals

Match the app's `gift-card-cart-presentation` coverage rule without importing the constructor, changing Education's labels or adding a browser run.

## Decisions

Use the same condition as Petsies and Budsies in `coverageText`: when `coverage.includeShippingAndTax === false`, return the translated quantity and product phrase before adding the separator and shipping phrase. Keep `countryCode` a required string. The existing code handles included and older estimates as well as cards without coverage. Keep the four-argument `makeBuilderChoices` fixture for older estimates.

## Risks / Trade-offs

An older theme would still claim shipping. Pair `37510-gift-card-personalization-education` with the app in a separate theme PR targeting `budsies-education-theme` and release them together. BulkOrders and Waggables have separate carts and no constructor; their themes stay unchanged.
