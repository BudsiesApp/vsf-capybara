import { useStore } from '@vue-storefront/core/application-services';
import { computed, Ref } from 'vue';

import CartItem from 'core/modules/cart/types/CartItem';
import { updateCartItemProductionTimeCustomizationState } from 'src/modules/customization-system';

export function useExistingCartItem (
  existingPlushieId: Ref<string | undefined>,
  sku?: Ref<string | undefined>
) {
  const applicationStore = useStore();
  const cartItems = computed<CartItem[]>(() => {
    return applicationStore.getters['cart/getCartItems'];
  });
  const existingCartItem = computed<CartItem | undefined>(() => {
    if (!existingPlushieId.value) {
      return;
    }

    let cartItem = cartItems.value.find((item) =>
      item.extension_attributes?.plushie_id === existingPlushieId.value && (!sku?.value || item.sku === sku.value)
    );

    if (!cartItem) {
      return;
    }

    // TODO: temporary until separate option value for "Standard"
    // production time will be added
    cartItem = updateCartItemProductionTimeCustomizationState(cartItem);

    return cartItem;
  });

  return {
    existingCartItem
  }
}
