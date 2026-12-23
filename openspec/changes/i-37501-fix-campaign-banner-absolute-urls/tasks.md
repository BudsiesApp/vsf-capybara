# Tasks

## 1. Image banner link

- [x] 1.1 In `PromoCampaignBanner.vue`, render the wrapper as a native `a` with `href` when `isUrlExternal()` recognises the campaign link, and keep `router-link` with `to` for a path and `div` without a link. Keep `target` and `aria-label` unchanged for both link elements. Verify with the tests in 1.2.
- [x] 1.2 Add `components/storyblok/PromoCampaignBanner.spec.ts`. Cover a full address and a path, each with `target_blank` set to `'_blank'` and to `''`: assert the element, the exact destination, the target, the announcement only for a new tab, and that both images are inside the link. Cover a banner without a link. Verify that the new tests pass.

## 2. Checks

- [x] 2.1 Run the TypeScript check, lint for the changed files and the maintained unit tests from the application. Verify that they pass.
- [ ] 2.2 In a local browser, with the campaign set to the same tab, click a banner linked to `https://www.budsies.com/giftcards/` and one linked to `/giftcards/`, each from the homepage and from a nested page. Then make one click with the new-tab setting and one at mobile width. Verify the opened address, that the same-tab path does not reload the page, and that the banner layout is unchanged.
