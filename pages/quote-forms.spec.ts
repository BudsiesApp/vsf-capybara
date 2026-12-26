import { shallowMount } from '@vue/test-utils';
import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';

import BulkQuote from './BulkQuote.vue';
import KeychainQuote from './KeychainQuote.vue';
import PillowQuote from './PillowQuote.vue';

jest.mock('config', () => ({ images: {} }));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: value => value }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog-next/hooks', () => ({ catalogHooksExecutors: { productPageVisited: jest.fn() } }));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({ PRODUCT_UNSET_CURRENT: 'UNSET' }));
jest.mock('theme/components/atoms/a-loading-spinner.vue', () => ({ name: 'Spinner', render: h => h('div') }));
jest.mock('theme/components/organisms/OBulkorders/o-bulk-quote-order-form.vue', () => ({ name: 'QuoteForm', props: ['product'], render: h => h('div', 'form') }));
jest.mock('theme/components/organisms/OBulkorders/o-keychain-quote-order-form.vue', () => ({ name: 'QuoteForm', props: ['product'], render: h => h('div', 'form') }));
jest.mock('theme/components/organisms/OBulkorders/o-pillow-quote-order-form.vue', () => ({ name: 'QuoteForm', props: ['product'], render: h => h('div', 'form') }));

const flush = async () => { for (let i = 0; i < 15; i++) await Vue.nextTick(); };

function deferred () {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((_resolve, _reject) => { resolve = _resolve; reject = _reject; });
  return { promise, resolve, reject };
}

describe.each([
  ['BulkQuote', BulkQuote, 'CustomBulkSample_bundle'],
  ['KeychainQuote', KeychainQuote, 'keychainBulkSample_bundle'],
  ['PillowQuote', PillowQuote, 'pillowBulkSample_bundle']
])('%s', (name, page: any, sku) => {
  let products: Record<string, ReturnType<typeof deferred>>;
  let customerTypes: ReturnType<typeof deferred>;
  let replace: jest.Mock;
  let mocks: any;

  const error = new Error('failed');

  beforeEach(() => {
    jest.clearAllMocks();
    products = {};
    customerTypes = deferred();
    replace = jest.fn();
    const getters = Vue.observable<Record<string, any>>({ 'product/getCurrentProduct': null });
    mocks = {
      $t: value => value,
      $router: { replace },
      $store: {
        getters,
        commit: jest.fn(),
        dispatch: jest.fn((action, payload) => {
          if (action === 'budsies/fetchCustomerTypes') return customerTypes.promise;
          const select = product => { getters['product/getCurrentProduct'] = product; };
          if (action === 'product/setCurrent') return Promise.resolve(select(payload));
          const request = products[payload.parentSku] = deferred();
          return request.promise.then(() => {
            const product = { sku: payload.parentSku };
            if (payload.setCurrent) select(product);
            return product;
          });
        })
      }
    };
  });

  const open = async () => {
    const wrapper = shallowMount(page, { propsData: { bundleProductSku: sku }, mocks });
    await flush();
    return wrapper;
  };
  const hasForm = wrapper => wrapper.findComponent({ name: 'QuoteForm' }).exists();

  it.each(['pending', 'failed'])('opens with a %s customer type request', async state => {
    if (state === 'failed') customerTypes.reject(error);
    const wrapper = await open();
    expect(hasForm(wrapper)).toBe(false);
    products[sku].resolve();
    await flush();
    expect(hasForm(wrapper)).toBe(true);
    expect(replace).not.toHaveBeenCalled();
    expect(catalogHooksExecutors.productPageVisited).toHaveBeenCalledTimes(1);
  });

  it('opens the error page when the product fails', async () => {
    await open();
    products[sku].reject(error);
    await flush();
    expect(replace.mock.calls).toEqual([[{ name: 'error' }]]);
    expect(catalogHooksExecutors.productPageVisited).not.toHaveBeenCalled();
  });

  it('ignores a failure once the customer starts leaving', async () => {
    const wrapper = await open();
    page.beforeRouteLeave.call(wrapper.vm, {}, {}, () => {});
    products[sku].reject(error);
    await flush();
    expect(replace).not.toHaveBeenCalled();
  });

  it('keeps the product of the next page when its own arrives late', async () => {
    const wrapper = await open();
    page.beforeRouteLeave.call(wrapper.vm, {}, {}, () => {});
    const nextProduct = { sku: 'next' };
    await mocks.$store.dispatch('product/setCurrent', nextProduct);
    products[sku].resolve();
    await flush();
    expect(mocks.$store.getters['product/getCurrentProduct']).toEqual(nextProduct);
    expect(catalogHooksExecutors.productPageVisited).not.toHaveBeenCalled();
  });

  if (name !== 'PillowQuote') {
    it('follows only the current product when the page is reused', async () => {
      const wrapper = await open();
      page.beforeRouteLeave.call(wrapper.vm, {}, {}, () => {});
      await wrapper.setProps({ bundleProductSku: 'other' });
      products[sku].reject(error);
      await flush();
      expect(replace).not.toHaveBeenCalled();
      products.other.reject(error);
      await flush();
      expect(replace.mock.calls).toEqual([[{ name: 'error' }]]);
    });

    it('shows the current product when the previous one arrives last', async () => {
      const wrapper = await open();
      page.beforeRouteLeave.call(wrapper.vm, {}, {}, () => {});
      await wrapper.setProps({ bundleProductSku: 'other' });
      products.other.resolve();
      await flush();
      products[sku].resolve();
      await flush();
      expect(wrapper.findComponent({ name: 'QuoteForm' }).props('product')).toEqual({ sku: 'other' });
      expect(catalogHooksExecutors.productPageVisited).toHaveBeenCalledTimes(1);
    });
  }

  it.each(['product', 'customer types'])('rejects the server render when the %s fail', async failed => {
    const Page = Vue.extend(page);
    Object.assign(Page.prototype, mocks);
    Object.defineProperty(Page.prototype, '$isServer', { value: true });
    const render = createRenderer().renderToString(new Page({ propsData: { bundleProductSku: sku } }));
    await flush();
    if (failed === 'product') {
      customerTypes.resolve();
      products[sku].reject(error);
    } else {
      products[sku].resolve();
      customerTypes.reject(error);
    }
    await expect(render).rejects.toThrow('failed');
    expect(replace).not.toHaveBeenCalled();
  });
});
