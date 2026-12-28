import { useStore } from '@vue-storefront/core/application-services';
import { computed, Ref, ref, watch } from 'vue';
import { SearchQuery } from 'storefront-query-builder';

import { Logger } from '@vue-storefront/core/lib/logger';
import Product from '@vue-storefront/core/modules/catalog/types/Product';

import {
  updateProductProductionTimeCustomizationData
} from 'src/modules/customization-system';
import { Order, OrderItem } from 'src/modules/orders-history';

function getSearchQuery (sku: string): SearchQuery {
  let productsQuery = new SearchQuery();

  productsQuery = productsQuery
    .applyFilter({ key: 'sku', value: { 'in': [sku] } })
    .applyFilter({ key: 'status', value: { 'in': [1] } });

  return productsQuery;
}

export function useOrderItemAlterationProductLoader (
  orderItem: Ref<OrderItem | undefined>,
  order: Ref<Order | undefined>
) {
  const applicationStore = useStore();
  const isLoading = ref<boolean>(false);
  // A product prepared before the Rush data is loaded loses its Production Time
  const isFirstLoadFinished = ref<boolean>(false);

  const alterationProductSku = computed<string | undefined>(() => {
    if (!orderItem.value) {
      return;
    }

    return orderItem.value.extension_attributes?.alteration_product?.sku;
  });

  const productBySkuDictionary = computed<Record<string, Product>>(() => {
    return applicationStore.getters['product/getProductBySkuDictionary'] || {};
  });

  const alterationProduct = computed<Product | undefined>(() => {
    const sku = alterationProductSku.value;

    if (!sku || !order.value || !isFirstLoadFinished.value) {
      return;
    }

    const product = productBySkuDictionary.value[sku];

    if (!product) {
      return;
    }

    return updateProductProductionTimeCustomizationData(
      product,
      applicationStore,
      {
        makeProductionTimeRequired: false,
        isDomestic: order.value.shipping_address?.country_id === 'US'
      }
    );
  });

  async function loadAlterationProduct (): Promise<void> {
    const sku = alterationProductSku.value;

    if (isLoading.value || !sku) {
      return;
    }

    isLoading.value = true;

    try {
      if (!productBySkuDictionary.value[sku]) {
        await applicationStore.dispatch('product/findProducts', {
          query: getSearchQuery(sku),
          options: {
            prefetchGroupProducts: true
          }
        });
      }

      await applicationStore.dispatch(
        'budsies/loadProductsRushAddons',
        { productSku: '' }
      );
    } catch (error) {
      Logger.error(error, 'alteration-product-loader')();
    } finally {
      isLoading.value = false;
      isFirstLoadFinished.value = true;
    }
  }

  watch(
    alterationProductSku,
    () => {
      void loadAlterationProduct();
    },
    { immediate: true }
  );

  return {
    alterationProduct,
    isLoading,
    loadAlterationProduct
  };
}
