<template>
  <div id="extra-charge-purchase">
    <div
      v-if="isLoading && !errorMessage"
      class="loader-container"
    >
      <div class="loader" />
    </div>

    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ pageStatus }}
    </p>
    <p class="sr-only" role="alert" aria-atomic="true">
      {{ errorMessage || '' }}
    </p>
    <p class="_message">
      {{ errorMessage || pageStatus }}
    </p>
  </div>
</template>

<script lang="ts">
import { useI18n, useRouter, useStore } from '@vue-storefront/core/application-services';
import { computed, defineComponent, onMounted, onBeforeUnmount, ref, Ref } from 'vue';

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { Logger } from '@vue-storefront/core/lib/logger';
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import Product from '@vue-storefront/core/modules/catalog/types/Product';

import {
  Customization,
  CustomizationStateItem,
  updateProductProductionTimeCustomizationData,
  useAvailableCustomizations,
  useCustomizationState,
  useCustomizationsBundleOptions
} from 'src/modules/customization-system';
import ServerError from 'src/modules/shared/types/server-error';
import { getCustomizationIdByOptionValueId } from 'src/modules/customization-system/helpers/get-customization-id-by-option-value-id';

import { useAddToCart } from 'theme/helpers/use-add-to-cart';

export function parseCustomizationStateQueryParam (
  customizationStateProp?: string,
  customizations: Customization[] = []
): CustomizationStateItem[] {
  if (!customizationStateProp) {
    return [] as CustomizationStateItem[];
  }

  try {
    const parsedValue = JSON.parse(customizationStateProp);

    if (!parsedValue || typeof parsedValue !== 'object') {
      throw new Error('Customization state is incorrect');
    }

    return Object.entries(parsedValue).reduce<CustomizationStateItem[]>((result, [id, value]) => {
      if (!value || typeof value !== 'object') {
        throw new Error('Customization state is incorrect');
      }

      const customizationId = getCustomizationIdByOptionValueId(customizations, id);

      if (!customizationId) {
        throw new Error('Customization state is incorrect');
      }

      const quantity = Number((value as any).qty);

      result.push({
        customization_id: customizationId,
        quantity: quantity && quantity > 0 ? quantity : 1,
        value: id
      });

      return result;
    }, []);
  } catch (error) {
    return [] as CustomizationStateItem[];
  }
}

export default defineComponent({
  name: 'ExtraChargePurchase',
  props: {
    sku: {
      type: String,
      required: true
    },
    plushieId: {
      type: String,
      required: true
    },
    qty: {
      type: String,
      required: true
    },
    customizationValues: {
      type: String,
      required: true
    }
  },
  setup (props) {
    const applicationStore = useStore();
    const applicationRouter = useRouter();
    const applicationI18n = useI18n();
    const PREPARING_ITEM_MESSAGE = applicationI18n.t('Preparing your item...').toString();

    const isLoading = ref<boolean>(true);
    const errorMessage = ref<string | null>(null);
    const pageStatus = ref<string>(PREPARING_ITEM_MESSAGE);
    const product: Ref<Product | undefined> = ref(undefined);
    const existingCartItem: Ref<CartItem | undefined> = ref(undefined);

    const INCORRECT_PURCHASE_LINK_MESSAGE = applicationI18n.t('Purchase link is incorrect.').toString();
    const ADDING_TO_CART_MESSAGE = applicationI18n.t('Adding to cart...').toString();

    const cartItems = computed<CartItem[]>(() => {
      return applicationStore.getters['cart/getCartItems'] || [];
    });

    const {
      selectedOptionValuesIds,
      updateCustomizationOptionValue,
      customizationOptionValue,
      customizationQuantity,
      customizationState,
      resetCustomizationState,
      mergeCustomizationState
    } = useCustomizationState();

    const quantity = computed<number>(() => {
      const parsedQuantity = Number(props.qty);

      if (Number.isNaN(parsedQuantity) || parsedQuantity < 1) {
        return 1;
      }

      return parsedQuantity;
    });

    const productCustomizations = computed<Customization[]>(() => {
      return product.value?.customizations || [];
    });

    const { availableOptionValues } = useAvailableCustomizations(
      productCustomizations,
      selectedOptionValuesIds,
      customizationOptionValue,
      updateCustomizationOptionValue
    );

    const { bundleOptions } = useCustomizationsBundleOptions(
      productCustomizations,
      customizationOptionValue,
      availableOptionValues,
      customizationQuantity
    );

    const { addToCartHandler } = useAddToCart(
      product,
      quantity,
      customizationState,
      bundleOptions,
      existingCartItem,
      props.plushieId
    );

    const matchingAlterationCartItem = computed<CartItem | undefined>(() => {
      return cartItems.value.find((item) => {
        const plushieId = item.extension_attributes?.plushie_id;

        return item.is_alteration_product &&
          String(plushieId) === props.plushieId &&
          item.sku === props.sku;
      });
    });

    const hasMissingRequiredParams = computed<boolean>(() => {
      return !props.sku || !props.plushieId || !props.qty || !props.customizationValues;
    });

    async function loadProduct (): Promise<boolean> {
      if (hasMissingRequiredParams.value) {
        errorMessage.value = INCORRECT_PURCHASE_LINK_MESSAGE;
        pageStatus.value = '';
        isLoading.value = false;
        return false;
      }

      isLoading.value = true;
      errorMessage.value = null;
      pageStatus.value = PREPARING_ITEM_MESSAGE;

      try {
        let [loadedProduct] = await Promise.all(
          [
            applicationStore.dispatch('product/loadProduct', {
              parentSku: props.sku,
              setCurrent: false
            }),
            applicationStore.dispatch('budsies/loadProductsRushAddons', {
              productSku: props.sku
            })
          ]
        );

        if (!loadedProduct) {
          errorMessage.value = INCORRECT_PURCHASE_LINK_MESSAGE;
          pageStatus.value = '';
          product.value = undefined;

          Logger.error(`Product is not loaded: ${props.sku}`, 'extra-charge-purchase')();
          return false;
        }

        loadedProduct = updateProductProductionTimeCustomizationData(
          loadedProduct,
          applicationStore
        );

        product.value = loadedProduct;

        const resolvedCustomizationState = parseCustomizationStateQueryParam(
          props.customizationValues,
          loadedProduct.customizations || []
        );

        if (resolvedCustomizationState.length === 0) {
          errorMessage.value = INCORRECT_PURCHASE_LINK_MESSAGE;
          pageStatus.value = '';
          return false;
        }

        resetCustomizationState();
        mergeCustomizationState(resolvedCustomizationState);

        return true;
      } catch (error) {
        errorMessage.value = INCORRECT_PURCHASE_LINK_MESSAGE;
        pageStatus.value = '';
        Logger.error((error as Error).message, 'extra-charge-purchase')();
        product.value = undefined;
        return false;
      } finally {
        isLoading.value = false;
      }
    }

    async function removeMatchingAlterationCartItem (): Promise<void> {
      const existingCartItem = matchingAlterationCartItem.value;

      if (!existingCartItem) {
        return;
      }

      await applicationStore.dispatch('cart/removeItem', { product: existingCartItem });
    }

    async function executePurchaseFlow (): Promise<void> {
      const isProductLoaded = await loadProduct();

      if (!isProductLoaded || !product.value) {
        return;
      }

      let isAdding = false;

      try {
        isLoading.value = true;
        errorMessage.value = null;
        pageStatus.value = ADDING_TO_CART_MESSAGE;

        await removeMatchingAlterationCartItem();
        isAdding = true;
        await addToCartHandler();
        await applicationRouter.replace({ name: 'detailed-cart' });
      } catch (error) {
        // A failed add says why: the connection was lost or the cart is gone
        errorMessage.value = isAdding && error instanceof ServerError
          ? error.message
          : applicationI18n.t('Sorry, we were unable to update your cart').toString();
        pageStatus.value = '';
        Logger.error((error as Error).message, 'extra-charge-purchase')();
      } finally {
        isLoading.value = false;
      }
    }

    const isUserSessionStarted = computed<boolean>(() => {
      return applicationStore.getters['user/getIsSessionStarted'];
    });

    onMounted(() => {
      if (isUserSessionStarted.value) {
        return executePurchaseFlow();
      }

      EventBus.$once('session-after-started', executePurchaseFlow);
    });

    onBeforeUnmount(() => {
      EventBus.$off('session-after-started', executePurchaseFlow);
    });

    return {
      errorMessage,
      isLoading,
      pageStatus
    };
  },
  metaInfo (): any {
    return {
      title: this.$t('Extra Charge Purchase')
    };
  }
});
</script>

<style lang="scss" scoped>
#extra-charge-purchase {
  box-sizing: border-box;
  padding: 0 var(--spacer-xs);
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;

  .loader-container {
    position: relative;
    display: flex;
    width: 4.8em;
    height: 4.8em;
    justify-content: center;
    align-items: center;

    .loader {
      position: absolute;
      width: 100%;
      height: 100%;
      border-radius: 100%;
      border: 2px solid var(--c-secondary);
      border-bottom-color: var(--c-primary);
      animation: rotate 1s linear infinite;
    }
  }

  ._message {
    margin-top: var(--spacer-base);
  }
}
</style>
