import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { i18nInjectionKey, storeInjectionKey } from '@vue-storefront/core/application-services';

import SuggestedItems from './orders-history-suggested-items.vue';

jest.mock('config', () => ({ products: {} }));
jest.mock('@storefront-ui/vue', () => ({ SfButton: { render: h => h('div') }, SfHeading: { render: h => h('div') } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/helpers', () => ({}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog/types/ProductGetters', () => ({ PRODUCT_LOCALIZED_PRICE_DICTIONARY: 'prices' }));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency' }));
jest.mock('src/modules/orders-history', () => ({ FETCH_SUGGESTED_PRODUCTS_ACTION: 'fetch', SUGGESTED_PRODUCTS_IDS_GETTER: 'ids' }));
jest.mock('src/modules/shared', () => ({ ProductEvent: {}, useMobileObserver: () => ({ isMobile: { value: false } }) }));
jest.mock('theme/helpers', () => ({ prepareCategoryProduct: product => product }));
jest.mock('theme/components/organisms/o-product-card.vue', () => ({ name: 'Card', props: ['product'], render: h => h('div') }));

it.each([
  ['the known suggestions', 'product/findProducts', [1, 2], [1]],
  ['nothing without known suggestions', 'product/findProducts', [2], []],
  ['nothing after a failed suggestion request', 'fetch', [], []]
])('finishes a failed load with %s', async (_, failedAction, ids, expected) => {
  const store = {
    getters: { 'product/getProductBySkuDictionary': { dog: { id: 1, sku: 'dog' } }, ids },
    dispatch: jest.fn(async action => {
      if (action === failedAction) throw new Error('failed');
      return ids;
    })
  };
  const wrapper = shallowMount(SuggestedItems, {
    provide: { [storeInjectionKey as symbol]: store, [i18nInjectionKey as symbol]: { t: (key: string) => key } },
    mocks: { $t: (key: string) => key }
  });
  for (let i = 0; i < 10; i++) await nextTick();

  expect((wrapper.vm as any).isDataLoading).toBe(false);
  expect(wrapper.findAllComponents({ name: 'Card' }).wrappers.map(card => card.props('product').id)).toEqual(expected);
  expect(wrapper.find('.orders-history-suggested-items').exists()).toBe(expected.length > 0);
});
