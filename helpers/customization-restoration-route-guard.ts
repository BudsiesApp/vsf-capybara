import { NavigationGuard } from 'vue-router';

import { isServer } from '@vue-storefront/core/helpers';

export const customizationRestorationRouteGuard: NavigationGuard = (to, from, next) => {
  // Evaluated before `next`: at this point the browser address already matches
  // the target on Back and Forward, but not yet when following a link
  const canUsePersistedCustomizationState = to.path === from.path ||
    (!isServer && window.location.pathname === to.path);

  next((vm) => {
    (vm as any).canUsePersistedCustomizationState = canUsePersistedCustomizationState;
  });
};
