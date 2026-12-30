import { ref } from 'vue';

import { useI18n, useStore } from '@vue-storefront/core/application-services';
import { isCartNotFoundError } from '@vue-storefront/core/modules/cart/helpers/is-cart-not-found-error';
import { Logger } from '@vue-storefront/core/lib/logger';
import type Task from '@vue-storefront/core/lib/sync/types/Task';

export type CheckoutAddressSaveResult = 'saved' | 'methodMissing' | 'failed';

export interface CheckoutAddressSaveOutcome {
  result: CheckoutAddressSaveResult,
  errorMessage: string
}

export interface CheckoutAddressSaveOptions {
  isStepLeft: () => boolean,
  allowLookup?: boolean
}

export function useCheckoutAddressSave () {
  const store = useStore();
  const i18n = useI18n();
  const saveError = ref('');

  function getOutcome (task: Task | undefined): CheckoutAddressSaveOutcome {
    if (task?.resultCode === 200) {
      return { result: 'saved', errorMessage: '' };
    }

    // A 404 never describes the address, so its technical message is not shown. A lost cart is a 404 too, and
    // takes the shopper to the cart page.
    if (task?.resultCode === 404 && !isCartNotFoundError(task)) {
      return {
        result: 'methodMissing',
        errorMessage: i18n.t(
          'The selected shipping method is no longer available. Press Continue to payment to load the current methods.'
        ).toString()
      };
    }

    // Magento rejects the data with 400. Messages with another status are technical.
    const message = task?.resultCode === 400 && typeof task.result === 'string' ? task.result : '';

    return {
      result: 'failed',
      errorMessage: message || i18n.t('Something went wrong. Please try again.').toString()
    };
  }

  // Saves the addresses in the checkout store. Resolves with nothing when the shopper left the step before that.
  async function saveAddress (
    { isStepLeft, allowLookup = false }: CheckoutAddressSaveOptions
  ): Promise<CheckoutAddressSaveOutcome | undefined> {
    saveError.value = '';

    // An older save that is still running must not win over this one.
    await store.dispatch('cart/waitForIdle');

    if (isStepLeft()) {
      return;
    }

    let task: Task | undefined;

    try {
      if (allowLookup && store.getters['cart/isShippingMethodsLookupOutdated']) {
        task = await store.dispatch('cart/syncTotals', { forceServerSync: true });
      } else {
        task = await store.dispatch('cart/fetchTotals', { requiresSave: true });
      }
    } catch (error) {
      Logger.error(error, 'checkout')();
    }

    return getOutcome(task);
  }

  return {
    saveError,
    saveAddress
  };
}
