import { createLocalVue, shallowMount } from '@vue/test-utils';
import Vue from 'vue';
import Vuex from 'vuex';

import MRelatedProducts from './m-related-products.vue';

jest.mock('config', () => ({}));
jest.mock('@storefront-ui/vue', () => ({ SfSection: { render (h) { return h('div', this.$slots.default); } } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog/queries/related', () => ({ prepareRelatedQuery: (_, skus) => skus }));
jest.mock('theme/components/molecules/m-product-carousel', () => ({ name: 'Carousel', props: ['products'], render: h => h('div') }));

const product = (sku: string) => ({ sku, product_links: [{ link_type: 'upsell', linked_product_sku: `${sku}-item` }] });
const flush = async () => { for (let i = 0; i < 10; i++) await Vue.nextTick(); };

function setup (find: jest.Mock) {
  const localVue = createLocalVue();
  localVue.use(Vuex);
  const store = new Vuex.Store({ modules: { product: {
    namespaced: true,
    state: { current: product('dog'), related: { related: ['other type'] } },
    getters: { getCurrentProduct: state => state.current, getProductRelated: state => state.related },
    mutations: {
      current: (state, value) => { state.current = value; },
      related: (state, { key, items }) => Vue.set(state.related, key, items)
    },
    actions: { findProducts: (_, { query }) => find(query[0]), related: ({ commit }, payload) => commit('related', payload) }
  } } });
  const wrapper = shallowMount(MRelatedProducts, { localVue, store, propsData: { type: 'upsell' }, stubs: { SfSection: false } });
  return {
    store,
    shown: () => {
      const carousel = wrapper.findComponent({ name: 'Carousel' });
      return carousel.exists() ? carousel.props('products') : [];
    }
  };
}

describe('MRelatedProducts', () => {
  it('removes the previous product list when the next search fails', async () => {
    const { shown, store } = setup(jest.fn(async sku => {
      if (sku === 'cat-item') throw new Error('failed');
      return { items: [sku] };
    }));
    await flush();
    expect(shown()).toEqual(['dog-item']);

    store.commit('product/current', product('cat'));
    await flush();
    expect(shown()).toEqual([]);
    expect(store.state.product.related.related).toEqual(['other type']);
  });

  it('keeps the current list when an earlier search fails late', async () => {
    let failFirst!: (error: Error) => void;
    const { shown, store } = setup(jest.fn()
      .mockReturnValueOnce(new Promise((resolve, reject) => { failFirst = reject; }))
      .mockResolvedValue({ items: ['cat-item'] }));
    store.commit('product/current', product('cat'));
    await flush();
    failFirst(new Error('failed'));
    await flush();
    expect(shown()).toEqual(['cat-item']);
  });
});
