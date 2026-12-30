import { useStore } from '@vue-storefront/core/application-services';
import { computed, Ref, ref } from 'vue';

import { Logger } from '@vue-storefront/core/lib/logger';
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import { SelectedBundleOption } from '@vue-storefront/core/modules/catalog/types/BundleOption';
import { setBundleProductOptionsAsync } from '@vue-storefront/core/modules/catalog/helpers';
import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { CustomizationStateItem, filterCustomizationState } from 'src/modules/customization-system';
import { normalizeProductPurchaseFlow, ProductPurchaseFlow, ServerError } from 'src/modules/shared';

import { assertProductAdded } from './assert-product-added.function';

export function useAddToCart (
  product: Ref<Product | undefined>,
  quantity: Ref<number>,
  customizationStateItems: Ref<CustomizationStateItem[]>,
  bundleOptions: Ref<Record<number, SelectedBundleOption>>,
  existingCartItem: Ref<CartItem | undefined>,
  existingPlushieId?: string,
  productPurchaseFlow?: ProductPurchaseFlow,
  waitForTotalsUpdate?: boolean,
  propagateAllErrors?: boolean
) {
  const applicationStore = useStore();
  const isSubmitting = ref<boolean>(false);
  const isCartLocked = computed<boolean>(() => applicationStore.getters['cart/isCartLocked']);

  function editItem (payload: {
    product: CartItem,
    waitForTotalsUpdate?: boolean
  }): Promise<void> {
    return applicationStore.dispatch('cart/editItem', payload);
  }

  async function addToCart (): Promise<void> {
    if (!product.value) {
      throw new Error('Product is not defined during adding to cart');
    }

    if (isSubmitting.value) {
      return;
    }

    isSubmitting.value = true;

    const productOption = setBundleProductOptionsAsync(
      null,
      {
        product: product.value,
        bundleOptions: bundleOptions.value
      }
    );

    const productToAddData: Partial<CartItem> = {
      qty: quantity.value,
      product_option: productOption,
      extension_attributes: {
        customization_state: filterCustomizationState(customizationStateItems.value),
        flow: normalizeProductPurchaseFlow(productPurchaseFlow)
      }
    };

    if (existingPlushieId) {
      if (!productToAddData.extension_attributes) {
        productToAddData.extension_attributes = {};
      }

      productToAddData.extension_attributes.plushie_id = existingPlushieId;
    }

    try {
      const addResult = await applicationStore.dispatch('cart/addItem', {
        productToAdd: Object.assign({}, product.value, productToAddData)
      });

      assertProductAdded(addResult);
    } catch (err) {
      if (propagateAllErrors) {
        throw err;
      }

      if (err instanceof ServerError) {
        throw err;
      }

      Logger.error(err, 'budsies')();
    } finally {
      isSubmitting.value = false;
    }
  }

  async function updateExistingCartItem (): Promise<void> {
    if (!existingCartItem.value) {
      throw new Error('Cart item is not defined');
    }

    if (isSubmitting.value) {
      return;
    }

    isSubmitting.value = true;

    const productOption = setBundleProductOptionsAsync(
      null,
      {
        product: existingCartItem.value,
        bundleOptions: bundleOptions.value
      }
    );

    const cartItemForUpdate: Partial<CartItem> = {
      qty: quantity.value,
      product_option: productOption,
      extension_attributes: {
        ...existingCartItem.value.extension_attributes,
        customization_state: filterCustomizationState(customizationStateItems.value),
        flow: normalizeProductPurchaseFlow(productPurchaseFlow)
      }
    };

    if (existingPlushieId) {
      if (!cartItemForUpdate.extension_attributes) {
        cartItemForUpdate.extension_attributes = {};
      }

      cartItemForUpdate.extension_attributes.plushie_id = existingPlushieId;
    }

    try {
      await editItem({
        product: Object.assign({}, existingCartItem.value, cartItemForUpdate),
        waitForTotalsUpdate
      });
    } catch (err) {
      if (propagateAllErrors) {
        throw err;
      }

      if (err instanceof ServerError) {
        throw err;
      }

      Logger.error(err, 'budsies')();
    } finally {
      isSubmitting.value = false;
    }
  }

  async function addToCartHandler (): Promise<void> {
    return existingCartItem.value ? updateExistingCartItem() : addToCart();
  }

  return {
    addToCartHandler,
    isCartLocked,
    isSubmitting
  }
}
