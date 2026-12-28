import { useStore } from '@vue-storefront/core/application-services';
import { computed, Ref, ref } from 'vue';

import { IS_CART_SYNCING } from '@vue-storefront/core/modules/cart';
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import throwServerErrorFromDiffLog from '@vue-storefront/core/modules/cart/helpers/throwServerErrorFromDiffLog';
import { PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID } from 'src/modules/customization-system';

export type AlterationCartOperation = 'save' | 'remove';

export function useAlterationCartUpdate (
  selectedOptionValuesIds: Ref<string[]>,
  existingCartItem: Ref<CartItem | undefined>,
  addToCartHandler: () => Promise<void>,
  isAddingToCart: Ref<boolean>
) {
  const store = useStore();
  const isRemoving = ref(false);
  const hasSelectedUpgrades = computed<boolean>(() => {
    return selectedOptionValuesIds.value.some(id => id !== PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID);
  });
  const operation = computed<AlterationCartOperation | undefined>(() => {
    if (hasSelectedUpgrades.value) {
      return 'save';
    }

    if (existingCartItem.value) {
      return 'remove';
    }

    return undefined;
  });
  const isSubmitting = computed<boolean>(() => {
    return isRemoving.value || isAddingToCart.value;
  });
  const isCartSyncing = computed<boolean>(() => store.getters[IS_CART_SYNCING]);
  const canSubmit = computed<boolean>(() => {
    return !!operation.value && !isSubmitting.value && !isCartSyncing.value;
  });

  async function submit (pendingOperation: AlterationCartOperation): Promise<void> {
    if (pendingOperation === 'remove') {
      const cartItem = existingCartItem.value;

      if (!cartItem) {
        return;
      }

      isRemoving.value = true;

      try {
        const diffLog = await store.dispatch('cart/removeItem', { product: cartItem, removeByParentSku: false });
        throwServerErrorFromDiffLog(diffLog);
      } finally {
        isRemoving.value = false;
      }

      return;
    }

    await addToCartHandler();
  }

  return { canSubmit, isSubmitting, operation, submit };
}
