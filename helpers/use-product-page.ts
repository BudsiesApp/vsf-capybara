import { useRouter, useStore } from '@vue-storefront/core/application-services';
import { computed, onBeforeMount, onServerPrefetch, ref, Ref, watch } from 'vue';

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { PRODUCT_UNSET_CURRENT } from '@vue-storefront/core/modules/catalog/store/product/mutation-types';
import { Logger } from '@vue-storefront/core/lib/logger';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';
import Product from 'core/modules/catalog/types/Product';
import { ProductEvent } from 'src/modules/shared';
import { updateProductProductionTimeCustomizationData } from 'src/modules/customization-system';

import { useComponentUnmountedChecker } from './use-component-unmounted-checker';

export function useProductPage (
  sku: Ref<string>,
  isLeavePage: Ref<boolean>
) {
  const applicationStore = useStore();
  const applicationRouter = useRouter();
  const { isUnmounted } = useComponentUnmountedChecker();
  let lastLoadId = 0;

  // the current product is shared: only the latest load of a page which wasn't left may set it
  function isAbandoned (loadId: number): boolean {
    return loadId !== lastLoadId || isLeavePage.value || isUnmounted.value;
  }
  const isDataLoaded = ref<boolean>(false);

  const currentProduct = computed<Product | undefined>(() => {
    const product = applicationStore.getters['product/getCurrentProduct'];

    if (!product?.sku || product.sku !== sku.value) {
      return null;
    }

    return product;
  });

  async function loadData (loadId: number): Promise<boolean> {
    isDataLoaded.value = false;
    applicationStore.commit(`product/${PRODUCT_UNSET_CURRENT}`);

    let [product] = await Promise.all(
      [
        applicationStore.dispatch('product/loadProduct', {
          parentSku: sku.value,
          setCurrent: false
        }),
        applicationStore.dispatch(
          'budsies/loadProductsRushAddons',
          { productSku: sku.value }
        )
      ]
    );

    if (isAbandoned(loadId)) {
      return false;
    }

    if (!product) {
      isDataLoaded.value = true;
      return true;
    }

    product = updateProductProductionTimeCustomizationData(
      product,
      applicationStore
    );

    await applicationStore.dispatch('product/setCurrent', product);

    catalogHooksExecutors.productPageVisited(product);

    isDataLoaded.value = true;
    return true;
  }

  async function loadDataInBrowser (): Promise<boolean> {
    const loadId = ++lastLoadId;

    try {
      return await loadData(loadId);
    } catch (error) {
      Logger.error(error, 'product-page')();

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

    if (!currentProduct.value) {
      return;
    }

    EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, currentProduct.value);
  });

  async function reloadData (): Promise<void> {
    if (!(await loadDataInBrowser()) || !currentProduct.value) {
      return;
    }

    EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, currentProduct.value);
  }

  watch(sku, reloadData);

  return {
    currentProduct,
    isDataLoaded,
    reloadData
  }
}
