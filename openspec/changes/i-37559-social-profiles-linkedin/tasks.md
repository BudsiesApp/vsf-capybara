# Tasks

## 1. Shared LinkedIn rendering

- [ ] 1.1 Add attributed `linkedin.svg` assets in `assets/social-icons/plain/` and `assets/social-icons/circled/`. Wire both through `prepareSocialIcon` and add the `LinkedIn` name in `components/social-profiles.vue` using the companion app's `SocialNetwork.LinkedIn`. Extend and run `components/social-profiles.spec.ts` to check both icon selections, destination, translated accessible name, absence of the count row when unset and the followers label when supplied.
- [ ] 1.2 In a development browser, inspect the real LinkedIn SVG beside other networks in desktop and mobile footers and in Circled and Plain Social Profiles blocks. Check size, alignment, inherited color, full block ring, link name and the existing two rows of three below 390px with six profiles.
