import { useRouter, useStore } from '@vue-storefront/core/application-services';
import { computed, onBeforeMount, onServerPrefetch, ref, Ref, watch } from 'vue';
import config from 'config';
import { SearchQuery } from 'storefront-query-builder';

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { PRODUCT_SET_PRODUCT_BY_SKU, PRODUCT_UNSET_CURRENT } from '@vue-storefront/core/modules/catalog/store/product/mutation-types';
import { Logger } from '@vue-storefront/core/lib/logger';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';
import Product from 'core/modules/catalog/types/Product';
import { ProductEvent } from 'src/modules/shared';
import { updateProductProductionTimeCustomizationData } from 'src/modules/customization-system';

export function useMultiProductsPage (
  skus: Ref<string[]>,
  isLeavePage: Ref<boolean>,
  initialSku?: Ref<string | undefined>
) {
  const applicationStore = useStore();
  const applicationRouter = useRouter();
  let lastLoadId = 0;
  const isDataLoaded = ref<boolean>(false);

  function getSearchQuery (productSkus: string[]) {
    let productsQuery = new SearchQuery();

    productsQuery = productsQuery
      .applyFilter({ key: 'sku', value: { in: productSkus } })
      .applyFilter({ key: 'status', value: { in: [1] } });

    if (config.products.listOutOfStockProducts === false) {
      productsQuery = productsQuery.applyFilter({ key: 'stock.is_in_stock', value: { eq: true } });
    }

    return productsQuery;
  }

  const currentProduct = computed<Product | undefined>(() => {
    const product = applicationStore.getters['product/getCurrentProduct'];

    if (!product?.sku) {
      return;
    }

    return product;
  });

  const productBySkuDictionary = computed<Record<string, Product>>(() => {
    return applicationStore.getters['product/getProductBySkuDictionary'] || {};
  });

  async function selectProduct (sku: string): Promise<void> {
    const product = productBySkuDictionary.value[sku];

    if (!product || currentProduct.value?.sku === sku) {
      return;
    }

    const productUpdated = updateProductProductionTimeCustomizationData(product, applicationStore);
    applicationStore.commit(`product/${PRODUCT_SET_PRODUCT_BY_SKU}`, productUpdated);
    await applicationStore.dispatch('product/setCurrent', productUpdated);

    if (!currentProduct.value) {
      return;
    }

    EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, currentProduct.value);
  }

  async function loadData (): Promise<void> {
    isDataLoaded.value = false;
    applicationStore.commit(`product/${PRODUCT_UNSET_CURRENT}`);

    await Promise.all([
      applicationStore.dispatch('product/findProducts', {
        query: getSearchQuery(skus.value),
        options: {
          prefetchGroupProducts: true
        }
      }),
      applicationStore.dispatch(
        'budsies/loadProductsRushAddons',
        { productSku: '' }
      )
    ]);

    const preferredSku = initialSku?.value && skus.value.includes(initialSku.value)
      ? initialSku.value
      : skus.value[0];

    if (preferredSku) {
      await selectProduct(preferredSku);
    }

    if (currentProduct.value) {
      catalogHooksExecutors.productPageVisited(currentProduct.value);
    }

    isDataLoaded.value = true;
  }

  onServerPrefetch(async () => {
    await loadData();
  });

  async function loadDataOrShowError (): Promise<void> {
    const loadId = ++lastLoadId;

    try {
      await loadData();
    } catch (error) {
      Logger.error(error, 'multi-products-page')();

      if (!isLeavePage.value && loadId === lastLoadId) {
        applicationRouter.replace({ name: 'error' });
      }
    }
  }

  // the preferred SKU can become known only after the data is loaded,
  // e.g. when it comes from a cart item on a full page load. Reloading also
  // remounts the form, which reads the cart item only on mount
  watch(
    () => initialSku?.value,
    async (sku) => {
      if (sku) {
        await loadDataOrShowError();
      }
    }
  );

  onBeforeMount(async () => {
    const preferredSku = initialSku?.value;

    // the current product can be left over from a previously visited page
    if (!currentProduct.value || (preferredSku && currentProduct.value.sku !== preferredSku)) {
      await loadDataOrShowError();
      return;
    }

    isDataLoaded.value = true;
  });

  return {
    currentProduct,
    isDataLoaded,
    productBySkuDictionary,
    selectProduct
  };
}
