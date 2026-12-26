import { createLocalVue, mount } from '@vue/test-utils';
import Vue from 'vue';
import VueRouter from 'vue-router';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import rootStore from '@vue-storefront/core/store';

import CrossSells from './CrossSells.vue';

jest.mock('config', () => ({ products: {} }));
jest.mock('@storefront-ui/vue', () => ({ SfButton: { render (h) { return h('button', { on: this.$listeners }); } } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: route => route }));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({ PRODUCT_UNSET_CURRENT: 'UNSET' }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ PRODUCT_LOCALIZED_PRICE_DICTIONARY: 'prices' }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: { getters: {}, dispatch: jest.fn(), commit: jest.fn() } }));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency' }));
jest.mock('src/modules/shared', () => ({ ProductEvent: { PRODUCT_LIST_SHOW: 'list-show' } }));
jest.mock('theme/helpers', () => ({ prepareCategoryProduct: product => product }));
jest.mock('theme/components/organisms/o-product-card.vue', () => ({ name: 'Card', props: ['product'], render (h) { return h('i', this.product.sku); } }));

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

function deferred () {
  let settleWith!: (error?: Error) => void;
  const promise = new Promise<void>((resolve, reject) => { settleWith = error => error ? reject(error) : resolve(); });
  return { promise, settleWith };
}

describe('CrossSells', () => {
  const error = new Error('failed');
  const linked = (sku: string) => [
    { link_type: 'crosssell', linked_product_sku: `${sku}-cross` },
    { link_type: 'upsell', linked_product_sku: `${sku}-up` }
  ];
  let products: any;
  let router: VueRouter;
  let results: Record<string, () => Promise<any>>;
  let mapping: ReturnType<typeof deferred>;
  let wrapper: any;

  const impressions = () => jest.mocked(EventBus.$emit).mock.calls.map(([, { categoryName, categoryId }]: any) => `${categoryId} ${categoryName}`);
  const add = (sku: string, data = {}) => Vue.set(products, sku, { id: sku, sku, parentSku: sku, ...data });

  beforeEach(async () => {
    jest.clearAllMocks();
    products = Vue.observable({});
    results = {};
    mapping = deferred();
    rootStore.getters = { 'product/getProductBySkuDictionary': products } as any;
    (rootStore.dispatch as jest.Mock).mockImplementation(async (action, payload) => {
      const sku = action === 'product/loadProduct' ? payload.parentSku : payload.query.getAppliedFilters()[0].value.in[0];
      if (results[sku]) await results[sku]();
      add(sku, action === 'product/loadProduct' ? { product_links: linked(sku) } : {});
    });
    const localVue = createLocalVue();
    localVue.use(VueRouter);
    const page = { render: h => h('div') };
    router = new VueRouter({
      mode: 'abstract',
      routes: [
        { path: '/', component: page },
        { path: '/cross/:parentSku', component: CrossSells, props: true },
        { path: '/cart', name: 'detailed-cart', component: page },
        { path: '/checkout', component: page }
      ]
    });
    router.beforeEach(async (to, from, next) => {
      if (to.path === '/checkout') await mapping.promise;
      next();
    });
    await router.push('/');
    wrapper = mount({ render: h => h('router-view') } as any, {
      localVue, router, mocks: { $store: rootStore, $t: (text: string) => text }, stubs: { TransitionGroup: { render (h) { return h('div', this.$slots.default); } } }
    });
  });

  afterEach(() => wrapper.destroy());

  const open = async (sku: string) => { await router.push(`/cross/${sku}`); await settle(); };

  it.each([['dog-cross', 'dog-up', 'Up Sells'], ['dog-up', 'dog-cross', 'Cross Sells']])('shows the other list when %s fails', async (failed, shown, list) => {
    results[failed] = () => Promise.reject(error);
    await open('dog');
    expect(wrapper.text()).toContain(shown);
    expect(wrapper.text()).not.toContain(failed);
    expect(impressions()).toEqual([`dog ${list}`]);
    expect(router.currentRoute.path).toBe('/cross/dog');
  });

  it('waits for the slower list before deciding', async () => {
    const slow = deferred();
    results['dog-cross'] = () => Promise.reject(error);
    results['dog-up'] = () => slow.promise;
    await open('dog');
    expect(router.currentRoute.path).toBe('/cross/dog');
    slow.settleWith();
    await settle();
    expect(impressions()).toEqual(['dog Up Sells']);
  });

  it.each([['dog'], ['dog-cross', 'dog-up']])('opens the cart when no offers are available (%s)', async (...failed) => {
    failed.forEach(sku => { results[sku] = () => Promise.reject(error); });
    await open('dog');
    expect(router.currentRoute.name).toBe('detailed-cart');
    expect(impressions()).toEqual([]);
  });

  it('leaves the customer alone after they start going to checkout', async () => {
    const lookup = deferred();
    results.dog = () => lookup.promise;
    await open('dog');
    router.push('/checkout');
    await settle();
    lookup.settleWith(error);
    await settle();
    expect(router.currentRoute.path).toBe('/cross/dog');
    mapping.settleWith();
    await settle();
    expect(router.currentRoute.path).toBe('/checkout');
  });

  it('does not report lists that finish after Continue to cart', async () => {
    const lookup = deferred();
    results['dog-up'] = () => lookup.promise;
    await open('dog');
    wrapper.find('button').trigger('click');
    await settle();
    lookup.settleWith();
    await settle();
    expect(router.currentRoute.name).toBe('detailed-cart');
    expect(impressions()).toEqual([]);
  });

  it('decides once for the latest parent product', async () => {
    const lookup = deferred();
    results.dog = () => lookup.promise;
    await open('dog');
    await open('cat');
    await open('dog');
    lookup.settleWith();
    await settle();
    expect(impressions()).toEqual(['cat Cross Sells', 'cat Up Sells', 'dog Cross Sells', 'dog Up Sells']);

    results.fox = () => Promise.reject(error);
    await open('fox');
    expect(router.currentRoute.name).toBe('detailed-cart');
  });
});
