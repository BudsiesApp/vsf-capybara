import { mount } from '@vue/test-utils';
import Vue, { defineComponent, nextTick, ref, Ref } from 'vue';
import { createRenderer } from 'vue-server-renderer';
import { routerInjectionKey, storeInjectionKey } from '@vue-storefront/core/application-services';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';

import { useMultiProductsPage } from './use-multi-products-page';
import { useProductPage } from './use-product-page';

jest.mock('config', () => ({ products: {} }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({
  PRODUCT_UNSET_CURRENT: 'UNSET', PRODUCT_SET_PRODUCT_BY_SKU: 'SET_BY_SKU'
}));
jest.mock('@vue-storefront/core/modules/catalog-next/hooks', () => ({ catalogHooksExecutors: { productPageVisited: jest.fn() } }));
jest.mock('src/modules/shared', () => ({ ProductEvent: { PRODUCT_PAGE_SHOW: 'show' } }));
jest.mock('src/modules/customization-system', () => ({ updateProductProductionTimeCustomizationData: product => product }));

async function flush () {
  for (let i = 0; i < 10; i++) await nextTick();
}

function deferred () {
  let resolve!: (value?: any) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<any>((_resolve, _reject) => { resolve = _resolve; reject = _reject; });
  return { promise, resolve, reject };
}

describe.each(['single product', 'Forevers products'])('required %s', type => {
  const isSingle = type === 'single product';
  let requests: ReturnType<typeof deferred>[];
  let loadRushAddons: jest.Mock;
  let replace: jest.Mock;
  let isLeavePage: Ref<boolean>;
  let sku: Ref<string>;
  let page: any;
  let options: any;

  beforeEach(() => {
    jest.clearAllMocks();
    requests = [];
    loadRushAddons = jest.fn().mockResolvedValue(undefined);
    replace = jest.fn();
    isLeavePage = ref(false);
    sku = ref('dog');
    const current = ref<any>(null);
    const bySku = ref<Record<string, any>>({});
    const store = {
      getters: {
        get 'product/getCurrentProduct' () { return current.value; },
        get 'product/getProductBySkuDictionary' () { return bySku.value; }
      },
      commit: jest.fn(type => { if (type === 'product/UNSET') current.value = null; }),
      dispatch: jest.fn((action, payload) => {
        if (action === 'budsies/loadProductsRushAddons') return loadRushAddons();
        if (action === 'product/setCurrent') { current.value = payload; return Promise.resolve(); }
        const request = deferred();
        requests.push(request);
        return request.promise.then(product => {
          if (product) bySku.value = { [product.sku]: product };
          return product;
        });
      })
    };
    options = {
      component: defineComponent({
        setup () {
          page = isSingle ? useProductPage(sku, isLeavePage) : useMultiProductsPage(ref(['dog', 'cat']), isLeavePage);
          return {};
        },
        render: h => h('div')
      }),
      provide: { [storeInjectionKey as symbol]: store, [routerInjectionKey as symbol]: { replace } }
    };
  });

  const open = async () => {
    const wrapper = mount(options.component, { provide: options.provide });
    await flush();
    return wrapper;
  };

  it.each(['product', 'rush'])('opens the error page when the %s lookup fails', async lookup => {
    if (lookup === 'rush') loadRushAddons.mockRejectedValue(new Error('failed'));
    await open();
    if (lookup === 'rush') requests[0].resolve({ sku: 'dog' });
    else requests[0].reject(new Error('failed'));
    await flush();

    expect(replace.mock.calls).toEqual([[{ name: 'error' }]]);
    expect(page.isDataLoaded.value).toBe(false);
    expect(EventBus.$emit).not.toHaveBeenCalled();
    expect(catalogHooksExecutors.productPageVisited).not.toHaveBeenCalled();
  });

  it('ignores a failure after the customer started leaving', async () => {
    await open();
    isLeavePage.value = true;
    requests[0].reject(new Error('failed'));
    await flush();
    expect(replace).not.toHaveBeenCalled();
  });

  it('keeps the missing-product behavior after a successful search', async () => {
    await open();
    requests[0].resolve(undefined);
    await flush();
    expect(page.isDataLoaded.value).toBe(true);
    expect(page.currentProduct.value).toBeFalsy();
    expect(replace).not.toHaveBeenCalled();
  });

  it('opens the form once the product and rush options load', async () => {
    await open();
    requests[0].resolve({ sku: 'dog' });
    await flush();
    expect(page.currentProduct.value).toEqual({ sku: 'dog' });
    expect(page.isDataLoaded.value).toBe(true);
    expect(EventBus.$emit).toHaveBeenCalledTimes(1);
  });

  it('rejects the server render', async () => {
    const render = createRenderer().renderToString(new Vue({ provide: options.provide, render: h => h(options.component) }));
    await flush();
    requests[0].reject(new Error('failed'));
    await expect(render).rejects.toThrow('failed');
    expect(replace).not.toHaveBeenCalled();
  });

  if (isSingle) {
    it('ignores an earlier product failure and handles the current one', async () => {
      await open();
      sku.value = 'cat';
      await flush();
      requests[0].reject(new Error('failed'));
      await flush();
      expect(replace).not.toHaveBeenCalled();

      requests[1].reject(new Error('failed'));
      await flush();
      expect(replace.mock.calls).toEqual([[{ name: 'error' }]]);
      expect(EventBus.$emit).not.toHaveBeenCalled();
    });

    it('restores a cleared product and handles a failed restore', async () => {
      const wrapper = await open();
      requests[0].resolve({ sku: 'dog' });
      await flush();
      const clear = () => options.provide[storeInjectionKey as symbol].commit('product/UNSET');

      clear();
      page.restoreProduct();
      requests[1].resolve({ sku: 'dog' });
      await flush();
      expect(page.currentProduct.value).toEqual({ sku: 'dog' });
      expect(EventBus.$emit).toHaveBeenCalledTimes(2);

      clear();
      page.restoreProduct();
      requests[2].reject(new Error('failed'));
      await flush();
      expect(replace.mock.calls).toEqual([[{ name: 'error' }]]);
      expect(EventBus.$emit).toHaveBeenCalledTimes(2);
      wrapper.destroy();
    });
  }
});
