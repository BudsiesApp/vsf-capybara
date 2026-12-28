import { useStore } from '@vue-storefront/core/application-services';
import { computed, Ref, ref, watch } from 'vue';
import { SearchQuery } from 'storefront-query-builder';

import { Logger } from '@vue-storefront/core/lib/logger';
import Product from '@vue-storefront/core/modules/catalog/types/Product';

import { updateProductProductionTimeCustomizationData } from 'src/modules/customization-system';
import { Order, OrderItem } from 'src/modules/orders-history';

function getSearchQuery (skus: string[]): SearchQuery {
  let productsQuery = new SearchQuery();

  productsQuery = productsQuery
    .applyFilter({ key: 'sku', value: { 'in': skus } })
    .applyFilter({ key: 'status', value: { 'in': [1] } });

  return productsQuery;
}

export function useAlterationProductsLoader (
  orders: Ref<Order[]>
) {
  const applicationStore = useStore();
  const isLoading = ref<boolean>(false);
  // A product prepared before the Rush data is loaded loses its Production Time
  const isFirstLoadFinished = ref<boolean>(false);

  const allOrderItems = computed<{ order: Order; item: OrderItem }[]>(() =>
    orders.value.flatMap(order => order.items.map(item => ({ order, item })))
  );

  const alterationProductSkus = computed<string[]>(() => {
    const skus = new Set<string>();

    for (const { item } of allOrderItems.value) {
      const alterationSku = item.extension_attributes?.alteration_product?.sku;
      const manufacturingExtraChargeSku = item.extension_attributes?.manufacturing_extra_charge_product?.sku;

      if (alterationSku) {
        skus.add(alterationSku);
      }

      if (manufacturingExtraChargeSku) {
        skus.add(manufacturingExtraChargeSku);
      }
    }

    return Array.from(skus);
  });

  const productBySkuDictionary = computed<Record<string, Product>>(() => {
    return applicationStore.getters['product/getProductBySkuDictionary'] || {};
  });

  const alterationProductByOrderItemId = computed<Record<number, Product>>(() => {
    const dictionary: Record<number, Product> = {};

    if (!isFirstLoadFinished.value) {
      return dictionary;
    }

    for (const { order, item } of allOrderItems.value) {
      const alterationSku = item.extension_attributes?.alteration_product?.sku;

      if (!alterationSku) {
        continue;
      }

      const product = productBySkuDictionary.value[alterationSku];

      if (!product) {
        continue;
      }

      const updatedProduct = updateProductProductionTimeCustomizationData(
        product,
        applicationStore,
        {
          makeProductionTimeRequired: false,
          isDomestic: order.shipping_address?.country_id === 'US'
        }
      );

      dictionary[item.item_id] = updatedProduct;
    }

    return dictionary;
  });

  async function loadAlterationProducts (): Promise<void> {
    if (isLoading.value || alterationProductSkus.value.length === 0) {
      return;
    }

    const notLoadedSkus: string[] = [];

    for (const sku of alterationProductSkus.value) {
      const product = productBySkuDictionary.value[sku];

      if (!product) {
        notLoadedSkus.push(sku);
      }
    }

    isLoading.value = true;

    if (notLoadedSkus.length === 0) {
      try {
        await applicationStore.dispatch(
          'budsies/loadProductsRushAddons',
          { productSku: '' }
        );
      } finally {
        isLoading.value = false;
        isFirstLoadFinished.value = true;
      }

      return;
    }

    try {
      // Both requests have to finish before the products can be prepared
      const results = await Promise.allSettled([
        applicationStore.dispatch('product/findProducts', {
          query: getSearchQuery(notLoadedSkus),
          options: {
            prefetchGroupProducts: true
          }
        }),
        applicationStore.dispatch(
          'budsies/loadProductsRushAddons',
          { productSku: '' }
        )
      ]);

      for (const result of results) {
        if (result.status === 'rejected') {
          Logger.error(result.reason, 'alteration-products-loader')();
        }
      }
    } finally {
      isLoading.value = false;
      isFirstLoadFinished.value = true;
    }
  }

  watch(
    alterationProductSkus,
    () => {
      void loadAlterationProducts();
    },
    { immediate: true }
  );

  return {
    isLoading,
    alterationProductByOrderItemId,
    loadAlterationProducts
  };
}
