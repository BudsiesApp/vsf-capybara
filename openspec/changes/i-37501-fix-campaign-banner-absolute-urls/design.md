# Design

## Context

`PromoCampaignBanner.vue` wraps both images in one dynamic component: a `div` without a link, otherwise a `router-link` whose `to` is the campaign's `link_url`. Vue Router treats a full web address as a relative path, which causes the wrong URL.

Magento delivers `link_url` either as a full address or as a path starting with `/`. It delivers `target_blank` as `'_blank'` or an empty string.

## Goals / Non-Goals

**Goals:** choose the correct link element for each of the two formats that Magento delivers.

**Non-Goals:** recognising addresses typed without a protocol, turning full addresses of the current storefront into paths, and changing links in other Storyblok components.

## Decisions

**Choose the wrapper by link format.** Keep the dynamic wrapper and add a third case. A link starting with a single `/` is a path, even when its query or fragment contains a full address. For other links, `isUrlExternal()`, already exported by `src/modules/vsf-storyblok-module`, decides. A full address gets a native `a` with `href`, a path gets `router-link` with `to`. `target` and `aria-label` are computed as today and shared by both, so the two images, the tab setting and the announcement need no separate handling.

**Do not use `sb-router-link`.** It makes the same choice, but it expects a Storyblok link field, which the campaign does not have. The banner would have to build one, convert `target_blank` to a boolean and pass the label only for new tabs. Two computed properties in the existing component are simpler.

## Risks / Trade-offs

- [A full address of the current storefront reloads the page] → Accepted. It reaches the right page, and Marketing can use a path to avoid the reload.
- [In the same tab, a path typed with capital letters, such as `/Pet-gifts/` for the page `/pet-gifts/`, shows the storefront's 404 page, as today. The redirect to lowercase works only when the page is requested from the server] → Accepted. Marketing types the path in lowercase.
- [In the same tab, a path to a page outside the storefront, such as `/blog/`, shows the storefront's 404 page, as today] → Accepted. Marketing uses the full address for such pages.
- [A link typed without a protocol, such as `www.budsies.com/giftcards/`, still fails because Magento delivers it as a path] → Accepted. No existing image banner uses this format.

## Migration Plan

Release through `petsies-theme` and propagate it to the other brand theme branches as usual. The change does not depend on an application or Magento release. Reverting the component restores the previous behaviour.
