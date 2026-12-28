# Proposal

## Why

The shared social profiles component has no icon or accessible label for LinkedIn. Both are needed to restore LinkedIn links in the footers and show them in existing Storyblok Social Profiles blocks.

## What Changes

- Supply the LinkedIn mark in the Circled and Plain icon sets and the name “LinkedIn” in the shared link label.
- Use each placement's current size, color, order and count presentation across all brands.

## Capabilities

### New Capabilities

- `social-profile-icons`: Render the network mark and accessible name for a social profile in the theme's shared component.

### Modified Capabilities

None.

## Impact

The theme needs two SVG assets and entries in `components/social-profiles.vue`. The companion Vue Storefront change supplies the network enum value. Brand footers and Storyblok blocks continue to use the same component.
