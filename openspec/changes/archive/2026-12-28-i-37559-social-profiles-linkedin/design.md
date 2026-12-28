# Design

## Context

All five footers and `components/storyblok/SocialProfiles.vue` use `components/social-profiles.vue`. That component chooses an inline SVG and the network name using the app's `SocialNetwork` enum.

## Goals / Non-Goals

Use the existing rendering and translation paths. Keep brand URLs, count visibility and ordering out of the theme. No footer overrides, new block fields or layout changes.

## Decisions

- Use the Font Awesome Free LinkedIn “in” mark with attribution in `assets/social-icons/{plain,circled}/linkedin.svg`. Match the existing plain marks and center the glyph inside the existing 44-unit ring design for Circled. Follow the neighboring fill and stroke attributes so theme and block colors work without extra asset variants or CSS.
- Import both SVGs with `?raw` and use `prepareSocialIcon` in both maps. Add `LinkedIn` to `names` under `SocialNetwork.LinkedIn`. The translated label templates already omit absent counts and use “followers” for networks other than YouTube. Per-brand labels or separate block rendering would duplicate these rules.

## Risks / Trade-offs

- Component tests mock SVGs → inspect the real marks at desktop and mobile sizes, including a colored block, to check alignment, contrast and the ring.
- The enum belongs to the app → pair this change with the matching Vue Storefront branch in CI and release builds.

## Migration Plan

Carry the shared change from `petsies-theme` into `budsies-theme`, `budsies-education-theme`, `bulkorders-theme` and `waggables-theme` through the usual theme merges. Deploy and roll back each theme with the corresponding app version. No Storyblok content migration is needed.
