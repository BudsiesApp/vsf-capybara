import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import { useStore } from '@vue-storefront/core/application-services';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { CartService } from '@vue-storefront/core/data-resolver';
import { cartStore } from '@vue-storefront/core/modules/cart/store';
import cartMutations from '@vue-storefront/core/modules/cart/store/mutations';
import { useEventAfterCartSettled } from 'theme/helpers/use-event-after-cart-settled';

jest.mock('@vue-storefront/core/application-services', () => ({ useStore: jest.fn() }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('config', () => ({ cart: { synchronize_totals: true }, queues: {}, entities: {} }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/app', () => ({ router: {} }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: (path: string) => path }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { info: () => () => {}, debug: () => () => {}, error: () => () => {}, warn: () => () => {} } }));
jest.mock('@vue-storefront/core/lib/storage-manager', () => ({ StorageManager: { get: jest.fn() } }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/data-resolver', () => ({ CartService: { getItems: jest.fn(), getTotals: jest.fn() } }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  calculateTotals: () => [],
  createOrderData: () => ({ country: 'US' }),
  createShippingInfoData: () => ({}),
  getAvailableShippingMethod: () => undefined,
  prepareShippingInfoForUpdateTotals: () => ({ 7: { item_id: 7, qty: 1 } })
}));
jest.mock('@vue-storefront/core/modules/cart/helpers/productsEquals', () => ({ __esModule: true, default: (a, b) => a.sku === b.sku }));
jest.mock('@vue-storefront/core/modules/cart/helpers/productChecksum', () => ({ __esModule: true, default: () => 'checksum' }));
jest.mock('src/modules/shared', () => ({ getProductOptions: () => ({}) }));
jest.mock('src/modules/customization-system', () => ({ getCartItemExtensionAttributes: () => undefined }));
jest.mock('storefront-query-builder', () => ({ SearchQuery: class { public applyFilter () { return this; } } }));
jest.mock('@vue-storefront/core/helpers', () => ({
  onlineHelper: { isOnline: true },
  isServer: false,
  PriceHelper: {}
}));
jest.mock('@vue-storefront/core/modules/cart', () => ({
  IS_CART_UPDATING: 'cart/IS_CART_UPDATING', IS_TOTALS_SYNCING: 'cart/IS_TOTALS_SYNCING', IS_COUPON_PROCESSING: 'cart/IS_COUPON_PROCESSING'
}));

Vue.use(Vuex);

function deferred () {
  let resolveDeferred!: () => void;
  const promise = new Promise<void>((resolve) => { resolveDeferred = resolve; });
  return { promise, resolve: resolveDeferred };
}

describe('cart readiness after a catalog refresh', () => {
  it.each(['catalog', 'totals'])('reports the cart when %s finishes last', async last => {
  jest.clearAllMocks();
  const catalog = deferred();
  const totals = deferred();
  const item = { sku: 'PLUSH-1', qty: 1, server_item_id: 7, type_id: 'bundle', name: 'Plushie',
    product_option: {},
    bundle_options: [{ option_id: 1, product_links: [] }],
    extension_attributes: { budsies_quote_item_totals: { regular_price: 100, final_price: 90 } }
  };
  const hydratedProduct = { ...item, category: [{ category_id: 4, name: 'Plushies', position: 1 }],
    description: 'Loaded after totals', bundle_options: [{ option_id: 1, product_links: [] }] };
  jest.mocked(CartService.getItems).mockResolvedValue({ resultCode: 200, result: [{ sku: item.sku, item_id: 7, qty: 1 }] } as any);
  jest.mocked(CartService.getTotals).mockImplementation(async () => {
    await totals.promise;

    return { resultCode: 200, result: { base_grand_total: 90, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: 90,
      base_discount_amount: 0, quote_currency_code: 'USD', items: [{ item_id: 7, qty: 1 }] } } as any;
  });
  const store = new Store<any>({ modules: {
    product: { namespaced: true, state: { dictionary: {} },
      getters: { getProductBySkuDictionary: (state) => state.dictionary },
      mutations: { loaded: (state) => { Vue.set(state.dictionary, item.sku, hydratedProduct); } },
      actions: { findProducts: async ({ commit }) => {
        await catalog.promise;
        commit('loaded');

        return { items: [hydratedProduct] };
      } }
    },
    checkout: { namespaced: true, getters: { getShippingDetails: () => ({}), getShippingMethods: () => [] } },
    cart: { namespaced: true,
      state: { ...(cartStore.state as () => any)(), cartItems: [item], cartIsLoaded: true, cartServerToken: 'quote' },
      getters: cartStore.getters, mutations: cartMutations,
      actions: { ...(cartStore.actions as any),
        waitForStartup: async () => {},
        pullMethods: () => {}
      }
    }
  } });
  jest.mocked(useStore).mockReturnValue(store);
  // The page is opened while the cart is being read
  const read = store.dispatch('cart/pullServerCart');
  const page = new Vue({ setup () { useEventAfterCartSettled(); }, render: (h) => h('div') }).$mount();
  try {
    if (last === 'catalog') {
      totals.resolve();
      await new Promise(resolve => setTimeout(resolve, 0));
      // The answered totals wait for the complete lines.
      expect(store.getters['cart/getLastTotalsSyncDate']).toBeFalsy();
      expect(EventBus.$emit).not.toHaveBeenCalledWith('cartViewed', expect.any(Object));
      catalog.resolve();
    } else {
      catalog.resolve();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(EventBus.$emit).not.toHaveBeenCalledWith('cartViewed', expect.any(Object));
      totals.resolve();
    }
    await read;
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(store.state.cart.cartServerLastTotalsSyncDate).toBeGreaterThan(0);
    expect(store.state.cart.cartItems[0].category).toEqual(hydratedProduct.category);
    expect(store.getters['cart/isTotalsSyncRequired']).toBe(false);
    expect(EventBus.$emit).toHaveBeenCalledWith('cartViewed', expect.any(Object));
  } finally { page.$destroy(); }
});
});
