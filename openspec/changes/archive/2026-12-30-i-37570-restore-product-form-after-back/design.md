# Design

## Context

`CustomizableProduct`, `PlushieProduct` and `ForeversCustomizeLater` each compare `to.path` with `from.path` in a `beforeRouteEnter` callback. Both a history return and a link from another page fail that comparison. The resulting `false` tells `useCustomizationStatePreservation` to delete the draft on mount.

The creation wizard also loses data on the way out. `PlushieProduct.beforeRouteLeave` commits `PRODUCT_UNSET_CURRENT` while the wizard is mounted. As the next route resolves, the wizard loses its SKU and available options. Its save watcher can overwrite the draft with this empty state. A subsequent restore rejects the missing SKU.

## Goals / Non-Goals

Decide once per form entry whether to restore. Save wizard work only when it can be restored. Keep the existing rules for switches within an open form, cart edits and ordered-item customization. Leave the app's router, storage keys and draft format unchanged.

## Decisions

### Capture the browser path in a shared theme guard

Use the same `beforeRouteEnter` guard on all three pages. Compute the permission **before calling `next`**, then pass that boolean to the page's existing `canUsePersistedCustomizationState` ref through `next(vm => …)`. By the time the callback runs, the browser already shows the destination in both cases.

| Entry | At guard execution in Vue Router 3 history mode | Decision |
| --- | --- | --- |
| Direct visit or reload | Registering queued routes matches the current path again (`to.path === from.path`) | Allow restoration |
| Back or Forward from another page | The browser has already moved to `to.path` | Allow restoration |
| Store link from another page | The router will update the browser address only after guards succeed | Start fresh |

The client creates the root Vue instance before `RouterManager.flushRouteQueue()` registers the theme routes. The first transition has already reached the requested path when the form guard runs. Retain the same-path allowance. For cross-page navigation, compare `window.location.pathname` with `to.path` only on the client (`!isServer`). The storefront serves these routes from the site root. Comparing paths leaves query parameters and fragments to their existing handlers.

This uses the existing page hook and a single browser read. The app's `url/isBackRoute` compares previously visited routes, so it can also match a link back to the product. The URL dispatcher resets `routerHelper.popStateDetected` before an asynchronous page necessarily resolves. A second listener would need its own rules for consuming and clearing events.

### Skip wizard saves without a selected product

Keep the product reset so the next page cannot inherit the wizard's product. In the theme's `components/customization-system/forms/creation-wizard-form.vue`, have `additionalPreservedData` return `undefined` when the new-product wizard has no current SKU. With a selection it still returns the SKU and step. Keep ordered-item mode unchanged.

In the app's `src/modules/customization-system/composables/use-customization-state-preservation.ts`, allow the supplied `additionalData` ref to yield `undefined`. This means the form has no complete draft to save: skip that write. Forms that omit the ref entirely continue saving as before. Capture its value alongside the answers before awaiting the storage mutex, so a queued save keeps the product and step that belong to those answers. This uses the existing watched input without teaching the shared composable about wizard fields.

Apply this rule only to saves. A fresh entry or successful add to cart still removes the draft, and the product reset cannot recreate it. Selecting a product makes the metadata available again and allows new work to save.

### A wizard that was left does not change the current product

A product lookup can still be running when the customer leaves. The current product is shared with the next wizard, so `use-creation-wizard-product-type-step.ts` uses the theme's unmount checker: after the wizard is destroyed it does not set the product and drops a pending type selection. `PlushieProduct.vue` removes the wizard in its leave guard, as the other two form pages do with their forms, so this also covers work that completes while the next page is still loading.

### Restore the form when history cancels leaving the page

The wizard and customize later tear their form down in the leave guard. Product pages keep theirs until the navigation is confirmed, but drop a load which finishes in the meantime. Returning through history before the next page loads cancels that navigation, and Vue Router 3 runs no hook for it. `helpers/use-cancelled-leave.ts` therefore listens for `popstate`: when the address is again the route the page has not actually left, the page allows restoration and brings the form back. The wizard page mounts a new wizard and customize later runs its product load again. A product page does so only when its product had not loaded.

A page load can still be running when the customer leaves or switches products. `use-product-page.ts` and `use-multi-products-page.ts` set the shared product and report a product view only if their page was not left. On product pages, where the SKU can change, only the latest load does so.

### Start wizard preselection only when the draft is unavailable

`helpers/use-creation-wizard-product-type-step.ts` currently starts URL preselection on mount in parallel with restoration. A late `setProductType` clears answers and advances the step even when both loads select Dog. If the saved type is Cat it also switches products. Waiting for both loads would still let both mutate the form.

Move the helper's mount-time preselection into a callable function. In `creation-wizard-form.vue`, pass it as `onPreservedStateUnavailable` to `useCustomizationStatePreservation`. Keep the checks for an existing product, a cart item and an absent URL type. Leave manual type selection and cart-item loading in place.

- **Saved SKU:** Only the restore path loads the product, merges the answers and restores the step, including the Type step (index 0) in a new-product wizard. Never start a competing URL selection.
- **Missing draft or store link:** The existing callback applies the URL type once, after any required draft removal. Without a type the customer can choose one.
- **Old draft missing its SKU:** The wizard already returns `false` from `beforeCustomizationStateMerge`. In the app composable, invoke the same callback once in this branch after removal settles, the stale restoration check passes and saving resumes. Starting selection before removal finishes could lose the new selection.
- **Product or rush lookup throws:** Keep the existing catch path separate. Release the wizard without invoking the callback or removing the draft. The customer can select a product manually, including the same one, or leave the draft for a later restore. A subsequent store link can still start fresh.

### Keep Forevers customize later drafts separate

`useMultiProductsPage` opens Dog. Each type uses its own SKU as the draft key. Keep the entry decision for the visit: on Back, Forward, reload or direct entry, selecting Cat or Other restores that type's draft. On a store-link visit the existing removal path clears Dog and each type opened. Unopened types remain available on a later resumable visit.

## Risks / Trade-offs

- **Router timing or base path changes** → Exercise the guard with history-mode navigation, including a link to the same destination after a history return. Revisit the path comparison if the storefront moves under a URL prefix.
- **Draft scope** → History reads the current saved draft. Per-visit copies could revive discarded or submitted data. Customize later customers must reselect Cat or Other to resume that type.
- **A link to the open form while another page is loading** → A direct link, or a URL rewrite that leads to the open page, cancels that navigation without a history event. A wizard or customize later form stays hidden until reload; no link to the open page was found on either. The header links directly to several product forms, for example Socks and Pajamas. A loaded product form stays visible; one whose product was still loading stays on its placeholder until reload. No store link rewritten to a product form was found. The saved draft is kept. Accepted: it needs a quick change of mind during loading.
