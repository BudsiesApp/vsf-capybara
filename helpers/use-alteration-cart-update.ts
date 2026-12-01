import { useStore } from '@vue-storefront/core/application-services';
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import throwServerErrorFromDiffLog from '@vue-storefront/core/modules/cart/helpers/throwServerErrorFromDiffLog';
import { PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID } from 'src/modules/customization-system';
import { computed, Ref, ref } from 'vue';

export function useAlterationCartUpdate (
  selectedOptionValuesIds: Ref<string[]>,
  existingCartItem: Ref<CartItem | undefined>,
  addToCartHandler: () => Promise<void>,
  isAddingToCart: Ref<boolean>
) {
  const store = useStore();
  const isRemoving = ref(false);
  const hasSelectedUpgrades = computed(() => selectedOptionValuesIds.value.some(
    id => id !== PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID
  ));
  const canAddToCart = computed(() => !!existingCartItem.value || hasSelectedUpgrades.value);
  const isSubmitting = computed(() => isRemoving.value || isAddingToCart.value);

  async function submit (): Promise<'removed' | 'added'> {
    const item = existingCartItem.value;
    if (item && !hasSelectedUpgrades.value) {
      isRemoving.value = true;
      try {
        const diffLog = await store.dispatch('cart/removeItem', { product: item, removeByParentSku: false });
        throwServerErrorFromDiffLog(diffLog);
        return 'removed';
      } finally {
        isRemoving.value = false;
      }
    }

    await addToCartHandler();
    return 'added';
  }

  return { canAddToCart, hasSelectedUpgrades, isSubmitting, submit };
}
