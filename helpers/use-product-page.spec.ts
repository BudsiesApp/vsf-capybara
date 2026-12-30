import { shallowMount } from '@vue/test-utils';
import Vue, { ref } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';

import { useMultiProductsPage } from './use-multi-products-page';
import { useProductPage } from './use-product-page';

jest.mock('@vue-storefront/core/application-services', () => ({
  useRouter: () => ({}),
  useStore: jest.fn()
}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $emit: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: {} }));
jest.mock('@vue-storefront/core/modules/catalog-next/hooks', () => ({
  catalogHooksExecutors: { productPageVisited: jest.fn() }
}));
jest.mock('config', () => ({ products: {} }));
jest.mock('src/modules/shared', () => ({ ProductEvent: {} }));
jest.mock('src/modules/customization-system', () => ({
  updateProductProductionTimeCustomizationData: product => product
}));

const loaders = {
  'product page': isLeavePage => useProductPage(ref('A'), isLeavePage),
  'multiple products page': isLeavePage => useMultiProductsPage(ref(['A']), isLeavePage)
};

async function flush (): Promise<void> {
  for (let turn = 0; turn < 10; turn++) {
    await Vue.nextTick();
  }
}

describe.each(Object.entries(loaders))('%s load', (name, useLoader) => {
  let finishLoads: (() => void)[];
  let dispatch: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    finishLoads = [];
    dispatch = jest.fn(action => {
      if (action !== 'product/loadProduct' && action !== 'product/findProducts') {
        return Promise.resolve();
      }

      return new Promise(resolve => finishLoads.push(() => resolve({ sku: 'A' })));
    });
    (useStore as jest.Mock).mockReturnValue({
      commit: jest.fn(),
      dispatch,
      getters: { 'product/getProductBySkuDictionary': { A: { sku: 'A' } } }
    });
  });

  function mountLoader () {
    const isLeavePage = ref(false);
    let loader;
    const wrapper = shallowMount({
      setup () {
        loader = useLoader(isLeavePage);
        return () => null;
      }
    });

    return { isLeavePage, loader, wrapper };
  }

  const setCurrentCalls = () => dispatch.mock.calls.filter(([action]) => action === 'product/setCurrent');

  it.each(['left', 'destroyed'])('does not set the product once the page is %s', async (how) => {
    const { isLeavePage, wrapper } = mountLoader();

    if (how === 'left') {
      isLeavePage.value = true;
    } else {
      wrapper.destroy();
    }

    finishLoads.forEach(finish => finish());
    await flush();

    expect(setCurrentCalls()).toHaveLength(0);
    expect(catalogHooksExecutors.productPageVisited).not.toHaveBeenCalled();
  });

  it('ignores a load which was superseded by a reload', async () => {
    const { loader } = mountLoader();

    void loader.reloadData();
    finishLoads[1]();
    await flush();
    finishLoads[0]();
    await flush();

    expect(setCurrentCalls()).toHaveLength(1);
  });
});
