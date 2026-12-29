import { createCartHarness, createServerItem } from '@vue-storefront/core/modules/cart/test/unit/fixtures/cart-harness';
import Vue from 'vue';
import { mount, Wrapper } from '@vue/test-utils';
import { storeInjectionKey } from '@vue-storefront/core/application-services/injection-keys';
import { CartService } from '@vue-storefront/core/data-resolver';
import * as types from '@vue-storefront/core/modules/cart/store/mutation-types';
import Checkout from '@vue-storefront/core/pages/Checkout';
import CheckoutTotalsRetry from './checkout-totals-retry.vue';

jest.mock('@vue-storefront/core/app', () => ({ router: {} }));
jest.mock('vue-offline/mixin', () => ({}));
jest.mock('@vue-storefront/core/mixins/composite', () => ({}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ currentStoreView: () => ({ i18n: { defaultCountry: 'US' } }), localizedRoute: (route: string) => route }));
jest.mock('@vue-storefront/core/request-services', () => ({ setServerRedirect: jest.fn() }));
jest.mock('@vue-storefront/core/modules/checkout', () => ({ CHECKOUT_UPDATE_SUCCESS_ORDER_DATA_MUTATION: 'checkout/success' }));
jest.mock('@vue-storefront/core/modules/cart', () => ({ IS_TOTALS_SYNCING: 'cart/IS_TOTALS_SYNCING' }));
jest.mock('@storefront-ui/vue', () => ({
  SfButton: { props: ['disabled'], render (h) { return h('button', { attrs: { disabled: this.disabled }, on: this.$listeners }, this.$slots.default); } }
}));

const choice = (selection: number) => ({ extension_attributes: { bundle_options: [{ option_id: 1, option_qty: 1, option_selections: [selection] }] } });
const failedRead = { resultCode: 500, result: 'Unavailable' } as any;

describe('payment while a cart change is not sent', () => {
  let cart: ReturnType<typeof createCartHarness>;
  let requests: string[];
  let retries: Wrapper<any>[];
  let page: Vue | undefined;

  const line = () => cart.cartItems()[0];
  const paymentTotals = () => cart.store.getters['cart/getPaymentTotals'];
  const sync = () => cart.store.dispatch('cart/sync', { forceClientState: true });
  const changeQuantity = (qty: number) => cart.store.commit(`cart/${types.CART_UPD_ITEM}`, { product: line(), qty });
  const changeChoice = () => cart.store.commit(`cart/${types.CART_UPD_ITEM_PROPS}`, { product: { ...line(), product_option: choice(12), isModified: true } });

  async function shownRetries () {
    await Vue.nextTick();
    return retries.map(retry => retry.text().includes('Order totals are unavailable. Refresh totals to continue.'));
  }

  function enterCheckout () {
    const checkout = new Vue({
      extends: Checkout,
      store: cart.store,
      computed: { isSuccess: () => false },
      methods: { activateSection: jest.fn(), localizedRoute: (route: string) => route },
      render: h => h('div')
    }).$mount() as Vue & { checkoutEntry: Promise<unknown> };
    page = checkout;
    return checkout.checkoutEntry;
  }

  async function clickRetry (retry: Wrapper<any>) {
    await retry.find('button').trigger('click');
    await new Promise<void>(resolve => {
      const stop = retry.vm.$watch('isRetrying', isRetrying => { if (!isRetrying) resolve(); }, { immediate: true });
      if (!retry.vm.isRetrying) stop();
    });
  }

  function holdNextUpdate () {
    let accept!: () => void;
    const updateItem = jest.mocked(CartService.updateItem).getMockImplementation() as (...args: any[]) => Promise<any>;
    const started = new Promise<void>(resolve => {
      jest.mocked(CartService.updateItem).mockImplementationOnce((token, item) => {
        resolve();
        return new Promise(resolve => { accept = () => resolve(updateItem(token, item)); });
      });
    });
    return { started, accept: () => accept() };
  }

  beforeEach(async () => {
    jest.resetAllMocks();
    cart = createCartHarness();
    requests = [];
    const readCart = jest.mocked(CartService.getItems).getMockImplementation() as (...args: any[]) => Promise<any>;
    jest.mocked(CartService.getItems).mockImplementation(() => {
      requests.push('read');
      return readCart();
    });
    jest.mocked(CartService.updateItem).mockImplementation(async (_, item: any) => {
      requests.push('send');
      Object.assign(cart.magentoItems[0], { qty: item.qty, product_option: item.product_option });
      return { resultCode: 200, result: JSON.parse(JSON.stringify(cart.magentoItems[0])) } as any;
    });
    jest.mocked(CartService.getTotals).mockImplementation(async () => {
      requests.push('totals');
      const total = cart.magentoItems[0].qty * 10;
      return { resultCode: 200, result: {
        base_grand_total: total, base_tax_amount: 0, base_shipping_amount: 0, base_subtotal: total, base_discount_amount: 0, quote_currency_code: 'USD',
        items: cart.magentoItems.map(({ item_id, qty }) => ({ item_id, qty }))
      } } as any;
    });
    cart.syncTotals.mockImplementation(({ dispatch }) => dispatch('overrideServerTotals', {}));
    cart.store.registerModule('notification', { namespaced: true, actions: { spawnNotification: () => {} } });
    cart.magentoItems = [createServerItem(1, 'bundle', { product_type: 'bundle', product_option: choice(11) })];
    await cart.pull();
    retries = [false, true].map(express => mount(CheckoutTotalsRetry, {
      propsData: { express }, provide: { [storeInjectionKey as symbol]: cart.store }, mocks: { $t: (text: string) => text }
    }));
    requests = [];
  });

  afterEach(() => {
    page?.$destroy();
    page = undefined;
    retries.forEach(retry => retry.destroy());
  });

  it.each([
    ['quantity', 'standard', () => changeQuantity(2), { qty: 2, selection: 11 }],
    ['quantity', 'express', () => changeQuantity(2), { qty: 2, selection: 11 }],
    ['choices', 'standard', changeChoice, { qty: 1, selection: 12 }]
  ])('blocks payment after a failed cart read until a retry sends the changed %s (%s)', async (_, context, change, expected) => {
    const retry = retries[context === 'express' ? 1 : 0];
    change();
    expect(paymentTotals()).toMatchObject({ base_grand_total: 10 });
    expect(await shownRetries()).toEqual([false, false]);

    jest.mocked(CartService.getItems).mockResolvedValueOnce(failedRead);
    await enterCheckout();
    expect(requests).toEqual(['totals']);
    expect(line().isModified).toBe(true);
    expect(paymentTotals()).toBeNull();
    expect(cart.store.getters['cart/canStartExpressCheckout']).toBe(false);
    expect(cart.store.getters['cart/isCartBusy']).toBe(false);
    expect(await shownRetries()).toEqual([true, true]);

    jest.mocked(CartService.getItems).mockResolvedValueOnce(failedRead);
    await clickRetry(retry);
    expect(requests).toEqual(['totals', 'totals']);
    expect(paymentTotals()).toBeNull();
    expect(await shownRetries()).toEqual([true, true]);

    requests = [];
    await clickRetry(retry);
    expect(requests).toEqual(['read', 'send', 'totals']);
    expect(cart.magentoItems[0]).toMatchObject({ qty: expected.qty, product_option: choice(expected.selection) });
    expect(paymentTotals()).toMatchObject({ base_grand_total: expected.qty * 10 });
    expect(cart.store.getters['cart/canStartExpressCheckout']).toBe(true);
    expect(await shownRetries()).toEqual([false, false]);
  });

  it('blocks payment when the cart read rejects', async () => {
    changeQuantity(2);
    jest.mocked(CartService.getItems).mockRejectedValueOnce(new Error('network'));
    await expect(enterCheckout()).rejects.toThrow('network');
    expect(paymentTotals()).toBeNull();
    expect(await shownRetries()).toEqual([true, true]);
  });

  it('keeps the retry when it sends the change but cannot refresh the totals', async () => {
    changeQuantity(2);
    jest.mocked(CartService.getItems).mockResolvedValueOnce(failedRead);
    await enterCheckout();
    jest.mocked(CartService.getTotals).mockRejectedValueOnce(new Error('network'));
    await clickRetry(retries[0]);
    expect(cart.magentoItems[0].qty).toBe(2);
    expect(await shownRetries()).toEqual([true, true]);

    await clickRetry(retries[0]);
    expect(paymentTotals()).toMatchObject({ base_grand_total: 20 });
    expect(await shownRetries()).toEqual([false, false]);
  });

  it('does not offer the retry for an edit in progress, also when the item changes again while it is sent', async () => {
    changeQuantity(2);
    expect(await shownRetries()).toEqual([false, false]);
    const update = holdNextUpdate();
    const first = sync();
    expect(await shownRetries()).toEqual([false, false]);
    await update.started;
    changeQuantity(3);
    update.accept();
    await first;
    expect(line()).toMatchObject({ qty: 3, isModified: true });
    expect(paymentTotals()).not.toBeNull();
    expect(await shownRetries()).toEqual([false, false]);

    await sync();
    expect(paymentTotals()).toMatchObject({ base_grand_total: 30 });
    expect(await shownRetries()).toEqual([false, false]);
  });

  it('refreshes the totals of a sent change when the shopper leaves checkout during the synchronization', async () => {
    changeQuantity(2);
    const update = holdNextUpdate();
    const entry = enterCheckout();
    await update.started;
    page?.$destroy();
    update.accept();
    await entry;
    expect(paymentTotals()).toMatchObject({ base_grand_total: 20 });
  });
});
