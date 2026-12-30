# Design

## Context

`CustomizableProduct`, `PlushieProduct` and `ForeversCustomizeLater` each compare `to.path` with `from.path` in a `beforeRouteEnter` callback. Both a history return and a link from another page fail that comparison. The resulting `false` tells `useCustomizationStatePreservation` to delete the draft on mount.

## Goals / Non-Goals

Make the decision once per form entry, before the child form attempts restoration. Keep the existing rules for switches within an open form, cart edits and ordered-item customization. Leave the app's router and storage contracts unchanged.

## Decisions

### Capture the browser path in a shared theme guard

Use the same `beforeRouteEnter` guard on all three pages. Compute the permission **before calling `next`**, then pass that boolean to the page's existing `canUsePersistedCustomizationState` ref through `next(vm => …)`. By the time the callback runs, the browser already shows the destination in both cases.

| Entry | At guard execution in Vue Router 3 history mode | Decision |
| --- | --- | --- |
| Direct visit or reload | Initial navigation (`from === VueRouter.START_LOCATION`) | Allow restoration |
| Back or Forward from another page | The browser has already moved to `to.path` | Allow restoration |
| Store link from another page | The router will update the browser address only after guards succeed | Start fresh |

Retain the existing same-path allowance. For cross-page navigation, compare `window.location.pathname` with `to.path` only on the client (`!isServer`). The storefront serves these routes from the site root. Comparing paths leaves query parameters and fragments to their existing handlers.

This uses the existing page hook and a single browser read. The app's `url/isBackRoute` compares previously visited routes, so it can also match a link back to the product. The URL dispatcher resets `routerHelper.popStateDetected` before an asynchronous page necessarily resolves. A second listener would need its own rules for consuming and clearing events.

### Keep the current draft as the only source of saved work

The existing form prop already controls restoration and deletion. The wizard also reads the saved product and step, and the forms remove saved state after a successful add to cart. Keeping that flow means a return through history can only recover what a reload would recover. Per-visit copies would risk reviving discarded or submitted data.

## Risks / Trade-offs

- **Router timing or base path changes** → Exercise the guard with history-mode navigation, including a link to the same destination after a history return. Revisit the path comparison if the storefront moves under a URL prefix.
- **Draft scope** → Keep the existing keys and saved fields. For example, Forevers customize later restores the draft for the SKU it loads on reload. This change does not add persistence for the product selector.
