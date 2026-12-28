import { shallowMount, Wrapper } from '@vue/test-utils';
import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';

import BudsiesPalsKitProduct from './BudsiesPalsKitProduct.vue';

jest.mock('@storefront-ui/vue', () => ({
  SfHeading: {
    name: 'SfHeading',
    props: ['level', 'title'],
    template: '<h1 :data-level="level">{{ title }}</h1>'
  }
}));

jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $emit: jest.fn() }
}));

jest.mock('@vue-storefront/core/filters', () => ({
  htmlDecode: (value: string) => value
}));

jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { error: () => () => {} }
}));

jest.mock('@vue-storefront/core/modules/catalog-next/hooks', () => ({
  catalogHooksExecutors: { productPageVisited: jest.fn() }
}));

jest.mock('src/modules/budsies', () => ({
  ProductStructuredData: { template: '<div />' }
}));

jest.mock('src/modules/shared', () => ({
  ProductEvent: { PRODUCT_PAGE_SHOW: 'product-page-show' }
}));

jest.mock('theme/components/molecules/m-block-story.vue', () => ({
  __esModule: true,
  default: { template: '<div />' }
}));

jest.mock('theme/components/organisms/o-budsies-pals-kit-product-order-form.vue', () => ({
  __esModule: true,
  default: {
    name: 'OBudsiesPalsKitProductOrderForm',
    props: ['hospitalsList', 'product'],
    template: '<form />'
  }
}));

interface CatalogProduct {
  name: string,
  sku: string
}

function mountPage (product: CatalogProduct | null, isDataLoaded = true): Wrapper<Vue> {
  const palsKitProduct = product || { name: 'Loaded Product', sku: 'palsKit' };

  return shallowMount(BudsiesPalsKitProduct as any, {
    data: () => ({ isDataLoaded }),
    mocks: {
      $store: {
        dispatch: jest.fn().mockResolvedValue(undefined),
        getters: {
          'product/getCurrentProduct': product,
          'product/getProductBySkuDictionary': {
            palsKit: palsKitProduct
          }
        }
      },
      $t: (message: string) => message
    },
    provide: {
      WindowObject: {}
    }
  });
}

describe('BudsiesPalsKitProduct', () => {
  let wrapper: Wrapper<Vue> | undefined;

  afterEach(() => {
    wrapper?.destroy();
    wrapper = undefined;
  });

  it.each([
    'Budsies Pals Vouchers',
    'Future Catalog Name'
  ])('renders the Magento product name in both headings: %s', (name) => {
    wrapper = mountPage({ name, sku: 'palsKit' });

    const headings = wrapper.findAllComponents({ name: 'SfHeading' });
    expect(headings.at(0).props('title')).toBe(name);
    expect(headings.at(1).props('title')).toBe(`Purchase ${name}`);
    expect(wrapper.text()).not.toContain('Budsies Pals Kit');
  });

  it('does not render product headings without the validated current product', () => {
    wrapper = mountPage(null);

    expect(wrapper.findAllComponents({ name: 'SfHeading' })).toHaveLength(0);
  });

  it('passes the current product object to the order form unchanged', () => {
    const product = { name: 'Budsies Pals Vouchers', sku: 'palsKit' };
    wrapper = mountPage(product);

    expect(wrapper.findComponent({ name: 'OBudsiesPalsKitProductOrderForm' }).props('product')).toBe(product);
  });

  describe('product lookup', () => {
    const palsKit = { name: 'Kit', sku: 'palsKit' };
    const pals = {
      sku: 'customPals_bundle',
      customizations: [{ name: 'Hospital', optionData: { values: [
        { id: 'b', name: 'Second', isEnabled: true, sn: 2 }, { id: 'a', name: 'First', isEnabled: true, sn: 1 }
      ] } }]
    };
    let settle: { resolve: () => void, reject: (error: Error) => void };
    let store: any;
    let replace: jest.Mock;

    const flush = async () => { for (let i = 0; i < 10; i++) await Vue.nextTick(); };
    const open = async (options: Record<string, any> = {}) => {
      wrapper = shallowMount(BudsiesPalsKitProduct as any, {
        mocks: { $store: store, $router: { replace }, $t: (message: string) => message },
        provide: { WindowObject: {} },
        ...options
      });
      await flush();
      return wrapper;
    };

    beforeEach(() => {
      jest.clearAllMocks();
      replace = jest.fn();
      const getters = Vue.observable<Record<string, any>>({
        'product/getCurrentProduct': null,
        'product/getProductBySkuDictionary': {}
      });
      store = {
        getters,
        commit: jest.fn(),
        dispatch: jest.fn((action, payload) => {
          if (action === 'product/setCurrent') {
            getters['product/getCurrentProduct'] = payload;
            return Promise.resolve();
          }
          return new Promise<void>((resolve, reject) => { settle = { resolve, reject }; });
        })
      };
    });

    it('opens the form with hospital choices', async () => {
      const page = await open();
      store.getters['product/getProductBySkuDictionary'] = { palsKit, customPals_bundle: pals };
      settle.resolve();
      await flush();

      expect(page.findComponent({ name: 'OBudsiesPalsKitProductOrderForm' }).props('hospitalsList'))
        .toEqual([{ id: 'a', name: 'First' }, { id: 'b', name: 'Second' }]);
      expect(EventBus.$emit).toHaveBeenCalledTimes(1);
      expect(replace).not.toHaveBeenCalled();
    });

    it('opens the error page without an impression when the search fails', async () => {
      await open();
      settle.reject(new Error('failed'));
      await flush();

      expect(replace.mock.calls).toEqual([[{ name: 'error' }]]);
      expect(EventBus.$emit).not.toHaveBeenCalled();
      expect(catalogHooksExecutors.productPageVisited).not.toHaveBeenCalled();
    });

    it('ignores a failure once the customer starts leaving', async () => {
      const page = await open();
      const next = jest.fn();
      (page.vm.$options as any).beforeRouteLeave.call(page.vm, {}, {}, next);
      expect(next).toHaveBeenCalledWith();
      settle.reject(new Error('failed'));
      await flush();

      expect(replace).not.toHaveBeenCalled();
      expect(EventBus.$emit).not.toHaveBeenCalled();
    });

    it('does not send a missing kit to the error page', async () => {
      const onError = jest.fn();
      const previousErrorHandler = Vue.config.errorHandler;
      await open();
      Vue.config.errorHandler = onError;

      try {
        settle.resolve();
        await flush();

        expect(onError.mock.calls[0][0]).toEqual(new Error('Product with "palsKit" sku not found'));
        expect(replace).not.toHaveBeenCalled();
        expect(EventBus.$emit).not.toHaveBeenCalled();
      } finally {
        Vue.config.errorHandler = previousErrorHandler;
      }
    });

    it('rejects the server render when the search fails', async () => {
      const Page = (BudsiesPalsKitProduct as any).extend({ inject: { window: { default: {} } } });
      Object.assign(Page.prototype, { $store: store, $router: { replace }, $t: (message: string) => message });
      const render = createRenderer().renderToString(new Page());
      await flush();
      settle.reject(new Error('failed'));

      await expect(render).rejects.toThrow('failed');
      expect(replace).not.toHaveBeenCalled();
    });
  });
});
