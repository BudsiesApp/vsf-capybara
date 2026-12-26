import { shallowMount } from '@vue/test-utils';
import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';

import BulkorderQuotation from './BulkorderQuotation.vue';

jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({ PRODUCT_UNSET_CURRENT: 'UNSET' }));
jest.mock('src/modules/budsies', () => ({
  BulkorderQuoteProductId: { PLUSHIE: 1, PILLOW: 2, KEYCHAIN: 3, PLUSH_KEYCHAIN: 4, ACRYLIC_KEYCHAIN: 5 }
}));
jest.mock('theme/components/organisms/o-bulkorder-quotation-form.vue', () => ({
  name: 'QuotationForm', props: ['bulkorderInfo', 'sampleProduct'], render (h) { return h('div', this.sampleProduct.sku); }
}));

const flush = async () => { for (let i = 0; i < 20; i++) await Vue.nextTick(); };
const PLUSH = 'CustomBulkSample_bundle';
const PILLOW = 'pillowBulkSample_bundle';

function deferred () {
  let resolve!: (value?: any) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<any>((_resolve, _reject) => { resolve = _resolve; reject = _reject; });
  return { promise, resolve, reject };
}

describe('BulkorderQuotation', () => {
  const error = new Error('failed');
  const orders = { 1: { id: 1, bulkorderProductId: 1 }, 2: { id: 2, bulkorderProductId: 2 } };
  let getters: Record<string, any>;
  let requests: Record<string, ReturnType<typeof deferred>>;
  let mocks: any;
  let replace: jest.Mock;

  const requested = () => mocks.$store.dispatch.mock.calls.filter(([action]) => action !== 'product/setCurrent').map(([, payload]) => payload.parentSku || payload);
  const open = async () => {
    const wrapper = shallowMount(BulkorderQuotation, { propsData: { bulkorderId: 1 }, mocks });
    await flush();
    return wrapper;
  };
  const form = wrapper => wrapper.findComponent({ name: 'QuotationForm' });
  const leave = wrapper => (wrapper.vm.$options as any).beforeRouteLeave.call(wrapper.vm, {}, {}, () => {});

  beforeEach(() => {
    requests = {};
    replace = jest.fn();
    getters = Vue.observable({
      'product/getCurrentProduct': undefined, 'product/getProductBySkuDictionary': {}, 'budsies/getBulkorderInfo': undefined
    });
    mocks = {
      $router: { replace },
      $store: {
        getters,
        commit: jest.fn(() => { getters['product/getCurrentProduct'] = undefined; }),
        dispatch: jest.fn((action, payload) => {
          if (action === 'product/setCurrent') {
            getters['product/getCurrentProduct'] = payload;
            return Promise.resolve();
          }
          const isOrder = action === 'budsies/loadBulkOrderInfo';
          const request = requests[isOrder ? payload : payload.parentSku] = deferred();
          return isOrder ? request.promise.then(() => { getters['budsies/getBulkorderInfo'] = orders[payload]; }) : request.promise;
        })
      }
    };
  });

  it('selects the sample when both lookups finish after mount', async () => {
    const wrapper = await open();
    requests[1].resolve();
    await flush();
    expect(form(wrapper).exists()).toBe(false);
    requests[PLUSH].resolve({ sku: PLUSH });
    await flush();
    expect(form(wrapper).props()).toEqual({ bulkorderInfo: orders[1], sampleProduct: { sku: PLUSH } });
    expect(requested()).toEqual([1, PLUSH]);
  });

  it.each([[undefined], [{ sku: PILLOW }]])('loads the missing sample of a known order with %p selected', async current => {
    getters['budsies/getBulkorderInfo'] = orders[1];
    getters['product/getCurrentProduct'] = current;
    const wrapper = await open();
    expect(form(wrapper).exists()).toBe(false);
    requests[PLUSH].resolve({ sku: PLUSH });
    await flush();
    expect(form(wrapper).props('sampleProduct')).toEqual({ sku: PLUSH });
    expect(requested()).toEqual([PLUSH]);
  });

  it('reuses a known sample', async () => {
    getters['product/getProductBySkuDictionary'] = { [PLUSH]: { sku: PLUSH } };
    const wrapper = await open();
    requests[1].resolve();
    await flush();
    expect(form(wrapper).exists()).toBe(true);
    expect(requested()).toEqual([1]);
  });

  it('shows hydrated data at once without loading it again', () => {
    getters['budsies/getBulkorderInfo'] = orders[1];
    getters['product/getCurrentProduct'] = { sku: PLUSH };
    const wrapper = shallowMount(BulkorderQuotation, { propsData: { bulkorderId: 1 }, mocks });
    expect(form(wrapper).exists()).toBe(true);
    expect(mocks.$store.dispatch).not.toHaveBeenCalled();
  });

  it.each(['order', 'sample', 'absent sample', 'quotes'])('opens the error page when the %s cannot load', async failed => {
    const wrapper = await open();
    if (failed === 'order') requests[1].reject(error);
    else requests[1].resolve();
    await flush();
    if (failed === 'sample') requests[PLUSH].reject(error);
    if (failed === 'absent sample') requests[PLUSH].resolve();
    if (failed === 'quotes') {
      requests[PLUSH].resolve({ sku: PLUSH });
      await flush();
      form(wrapper).vm.$emit('quotes-loading-failed', 1);
    }
    await flush();
    expect(replace.mock.calls).toEqual([[{ name: 'error' }]]);
  });

  it('leaves the next page alone after the customer starts leaving', async () => {
    const wrapper = await open();
    requests[1].resolve();
    await flush();
    leave(wrapper);
    requests[PLUSH].resolve({ sku: PLUSH });
    await flush();
    expect(getters['product/getCurrentProduct']).toBeUndefined();

    const next = await open();
    await flush();
    requests[PLUSH].resolve({ sku: PLUSH });
    await flush();
    const child = form(next).vm;
    leave(next);
    child.$emit('quotes-loading-failed', 1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('follows the latest order when the page is reused', async () => {
    const wrapper = await open();
    await wrapper.setProps({ bulkorderId: 2 });
    requests[1].resolve();
    await flush();
    requests[2].resolve();
    await flush();
    requests[PILLOW].resolve({ sku: PILLOW });
    await flush();
    expect(form(wrapper).props()).toEqual({ bulkorderInfo: orders[2], sampleProduct: { sku: PILLOW } });

    form(wrapper).vm.$emit('quotes-loading-failed', 1);
    expect(replace).not.toHaveBeenCalled();
    form(wrapper).vm.$emit('quotes-loading-failed', 2);
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('continues with the latest order after an earlier one fails', async () => {
    const wrapper = await open();
    await wrapper.setProps({ bulkorderId: 2 });
    requests[1].reject(error);
    await flush();
    requests[2].resolve();
    await flush();
    requests[PILLOW].resolve({ sku: PILLOW });
    await flush();
    expect(replace).not.toHaveBeenCalled();
    expect(form(wrapper).exists()).toBe(true);
  });

  it.each([true, false])('renders or rejects on the server (sample available: %p)', async isAvailable => {
    const Page = (BulkorderQuotation as any).extend();
    Object.assign(Page.prototype, mocks);
    const render = createRenderer().renderToString(new Page({ propsData: { bulkorderId: 1 } }));
    await flush();
    requests[1].resolve();
    await flush();
    if (isAvailable) {
      requests[PLUSH].resolve({ sku: PLUSH });
      await expect(render).resolves.toContain(PLUSH);
    } else {
      requests[PLUSH].reject(error);
      await expect(render).rejects.toThrow('failed');
      expect(replace).not.toHaveBeenCalled();
    }
  });
});
