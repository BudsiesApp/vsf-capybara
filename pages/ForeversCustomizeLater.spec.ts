import Vuex from 'vuex';
import Vue from 'vue';
import { shallowMount } from '@vue/test-utils';
import { useStore } from '@vue-storefront/core/application-services';

import Page from './ForeversCustomizeLater.vue';

jest.mock('@vue-storefront/core/application-services', () => ({ useStore: jest.fn() }));
jest.mock('@vue-storefront/core/request-services', () => ({
  useRequestServices: () => ({ host: 'test' })
}));
jest.mock('config', () => ({ products: { listOutOfStockProducts: true } }));
jest.mock('storefront-query-builder', () => ({
  SearchQuery: class {
    public applyFilter () {
      return this;
    }
  }
}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $on: jest.fn(), $off: jest.fn(), $emit: jest.fn() }
}));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({
  PRODUCT_SET_PRODUCT_BY_SKU: 'set-by-sku',
  PRODUCT_UNSET_CURRENT: 'unset-current'
}));
jest.mock('@vue-storefront/core/modules/catalog-next/hooks', () => ({
  catalogHooksExecutors: { productPageVisited: jest.fn() }
}));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: value => value } }));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: value => value }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));
jest.mock('src/modules/budsies', () => ({ ProductStructuredData: {} }));
jest.mock('src/modules/customization-system', () => ({
  CustomizationType: {},
  OptionType: {},
  WidgetType: {},
  updateProductProductionTimeCustomizationData: product => product
}));
jest.mock('src/modules/shared', () => ({
  FOREVERS_DOG_BUNDLE_SKU: 'dog',
  FOREVERS_CAT_BUNDLE_SKU: 'cat',
  FOREVERS_OTHER_BUNDLE_SKU: 'other',
  ProductEvent: {},
  ProductPurchaseFlow: {}
}));
jest.mock('theme/helpers/use-form-page-readiness', () => ({
  useFormPageReadiness: () => ({ onFormReady: () => undefined, onStoryRendered: () => undefined })
}));
jest.mock('theme/helpers/use-existing-cart-item', () => ({
  useExistingCartItem: () => {
    const store = require('@vue-storefront/core/application-services').useStore();

    return { existingCartItem: require('vue').computed(() => store.state.cartItem) };
  }
}));
jest.mock('theme/components/customization-system/customization-option.vue', () => ({}));
jest.mock('theme/components/customization-system/forms/form-with-images-gallery.vue', () => ({}));
jest.mock(
  'theme/components/customization-system/forms/placeholders/form-with-images-gallery-placeholder.vue',
  () => ({})
);
jest.mock('theme/components/molecules/m-block-story.vue', () => ({}));

const dictionary = { dog: { sku: 'dog' }, cat: { sku: 'cat' } };
const renderedSkus: string[] = [];
const mountedItemSkus: (string | undefined)[] = [];

const Form = {
  name: 'FormWithImagesGallery',
  props: ['product', 'existingCartItem'],
  mounted (this: any) {
    mountedItemSkus.push(this.existingCartItem?.sku);
  },
  render (this: any, h) {
    renderedSkus.push(`${this.existingCartItem?.sku}:${this.product.sku}`);

    return h('div');
  }
};

function mountPage (current: { sku: string } | null, cartItem?: { sku: string }) {
  Vue.use(Vuex);
  renderedSkus.length = 0;
  mountedItemSkus.length = 0;

  const store = new Vuex.Store<any>({
    state: { current, cartItem },
    getters: {
      'product/getCurrentProduct': state => state.current,
      'product/getProductBySkuDictionary': () => dictionary
    },
    mutations: {
      'product/set-by-sku': () => undefined,
      'product/unset-current': state => { state.current = null; },
      current: (state, product) => { state.current = product; },
      cartItem: (state, item) => { state.cartItem = item; }
    },
    actions: {
      'product/findProducts': () => undefined,
      'budsies/loadProductsRushAddons': () => undefined,
      'product/setCurrent': ({ commit }, product) => commit('current', product)
    }
  });
  (useStore as jest.Mock).mockReturnValue(store);

  const wrapper = shallowMount(Page, {
    store,
    stubs: { FormWithImagesGallery: Form }
  });

  return { store, wrapper };
}

const flush = () => new Promise(resolve => setTimeout(resolve));

describe('ForeversCustomizeLater with an existing cart item', () => {
  it.each([
    ['no current product', null],
    ['a current product left over from another page', { sku: 'other' }]
  ])('opens with the item product when there is %s', async (_, current) => {
    const { wrapper } = mountPage(current, { sku: 'cat' });
    await flush();

    expect(renderedSkus).toContain('cat:cat');
    expect(renderedSkus.every(skus => skus === 'cat:cat')).toBe(true);
    wrapper.destroy();
  });

  it.each(['cat', 'dog'])('remounts the form for a %s item loaded after the page', async (sku) => {
    const { store, wrapper } = mountPage(dictionary.dog);
    await flush();
    expect(renderedSkus).toContain('undefined:dog');

    store.commit('cartItem', { sku });
    await flush();

    expect(renderedSkus).not.toContain('cat:dog');
    expect(renderedSkus).toContain(`${sku}:${sku}`);
    expect(mountedItemSkus).toEqual([undefined, sku]);
    wrapper.destroy();
  });
});
