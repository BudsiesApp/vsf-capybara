import { useRouter, useStore } from '@vue-storefront/core/application-services';
import { computed, onBeforeMount, onServerPrefetch, ref, Ref } from 'vue';
import config from 'config';
import { SearchQuery } from 'storefront-query-builder';

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { PRODUCT_SET_PRODUCT_BY_SKU, PRODUCT_UNSET_CURRENT } from '@vue-storefront/core/modules/catalog/store/product/mutation-types';
import { Logger } from '@vue-storefront/core/lib/logger';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';
import Product from 'core/modules/catalog/types/Product';
import { ProductEvent } from 'src/modules/shared';
import { updateProductProductionTimeCustomizationData } from 'src/modules/customization-system';

import { useComponentUnmountedChecker } from './use-component-unmounted-checker';

export function useMultiProductsPage (
  skus: Ref<string[]>,
  isLeavePage: Ref<boolean>,
  initialSku?: Ref<string | undefined>
) {
  const applicationStore = useStore();
  const applicationRouter = useRouter();
  const isDataLoaded = ref<boolean>(false);
  const { isUnmounted } = useComponentUnmountedChecker();
  let lastLoadId = 0;

  // the current product is shared: only the latest load of a page which wasn't left may set it
  function isAbandoned (loadId: number): boolean {
    return loadId !== lastLoadId || isLeavePage.value || isUnmounted.value;
  }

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

  async function loadData (loadId: number): Promise<boolean> {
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

    if (isAbandoned(loadId)) {
      return false;
    }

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
    return true;
  }

  async function loadDataInBrowser (): Promise<boolean> {
    const loadId = ++lastLoadId;

    try {
      return await loadData(loadId);
    } catch (error) {
      Logger.error(error, 'multi-products-page')();

      if (!isAbandoned(loadId)) {
        applicationRouter.replace({ name: 'error' });
      }

      return false;
    }
  }

  onServerPrefetch(async () => {
    await loadData(++lastLoadId);
  });

  onBeforeMount(async () => {
    if (!currentProduct.value && !(await loadDataInBrowser())) {
      return;
    }

    isDataLoaded.value = true;
  });

  return {
    currentProduct,
    isDataLoaded,
    productBySkuDictionary,
    reloadData: loadDataInBrowser,
    selectProduct
  };
}
