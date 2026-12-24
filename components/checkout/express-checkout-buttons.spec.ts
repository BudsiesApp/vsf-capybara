import Vue from 'vue';
import Vuex from 'vuex';
import { shallowMount } from '@vue/test-utils';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { useStore } from '@vue-storefront/core/application-services';
import CartEvents from 'src/modules/shared/types/cart-events';
import addressKeys from '@vue-storefront/core/modules/checkout/types/address-keys';
import ExpressCheckoutButtons from './express-checkout-buttons.vue';

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: jest.fn(), useRouter: () => ({}), useI18n: () => ({ t: (key: string) => key })
}));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (key: string) => key } }));
jest.mock('@vue-storefront/core/modules/checkout', () => ({
  ...jest.requireActual('@vue-storefront/core/modules/checkout/composables/use-order-creation'),
  CHECKOUT_UPDATE_SHIPPING_DETAILS_MUTATION: 'update-shipping',
  CHECKOUT_UPDATE_PAYMENT_DETAILS_MUTATION: 'update-payment'
}));
jest.mock('@vue-storefront/core/lib/modules', () => ({ registerModule: jest.fn() }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({
  currentStoreView: () => ({ i18n: { defaultCountry: 'US' } })
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({
  Logger: { warn: () => () => {}, error: () => () => {} }
}));
jest.mock('@vue-storefront/core/modules/order', () => ({ OrderModule: {} }));
jest.mock('@vue-storefront/core/modules/cart', () => ({}));
jest.mock('@storefront-ui/vue', () => ({ SfButton: {} }));
const mockValidateAddress = jest.fn();
const mockCancelValidation = jest.fn();
jest.mock('src/modules/address', () => ({
  useAddressValidation: () => ({
    validateAddress: (...args) => mockValidateAddress(...args),
    completeValidation: () => {},
    cancelValidation: () => mockCancelValidation()
  })
}));
jest.mock('src/modules/persisted-customer-data', () => ({}));
jest.mock('src/modules/payment-braintree', () => ({
  PaymentPayPal: { name: 'PaymentPayPal', render: (h) => h('div') },
  supportedMethodsCodes: { PAY_PAL: 'paypal' },
  SET_PAYMENT_METHOD_NONCE_MUTATION: 'clear-nonce'
}));
jest.mock('src/modules/vsf-amazon-pay', () => ({
  PaymentAmazonPay: { name: 'PaymentAmazonPay', render: (h) => h('div') },
  SupportedMethodCodes: { AMAZON_PAY: 'amazon' },
  CLEAR_AMAZON_SESSION_ID_MUTATION: 'clear-session', AMAZON_SESSION_ID_GETTER: 'amazon/session'
}));
jest.mock('src/modules/shared', () => ({
  CartEvents: jest.requireActual('src/modules/shared/types/cart-events').default,
  PaymentType: { EXPRESS_CHECKOUT: 'express' },
  PAYMENT_ERROR_EVENT: 'payment_error_event',
  createPhoneHelpers: () => ({}),
  useExpressCheckoutTotals: () => ({})
}));

Vue.use(Vuex);

beforeEach(() => {
  mockValidateAddress.mockReset().mockResolvedValue(true);
  mockCancelValidation.mockReset();
});

const address = Object.fromEntries(addressKeys.map(key => [key, '']));

function mountWithStore () {
  const placeOrder = jest.fn();
  const store = new Vuex.Store({
    state: { user: { current: null }, cart: { cartItems: [], cartServerToken: 'quote', platformTotals: { base_grand_total: 0, quote_currency_code: 'USD' } } },
    getters: {
      'cart/getPaymentTotals': s => s.cart.platformTotals,
      'cart/canStartExpressCheckout': () => true,
      'cart/isVirtualCart': () => true,
      'checkout/getPersonalDetails': () => ({}),
      'checkout/getShippingDetails': () => address,
      'checkout/getPaymentDetails': () => address,
      'checkout/getPaymentMethods': () => [{ code: 'paypal' }],
      'braintree/braintreeClient': () => ({}),
      'braintree/paymentMethodNonce': () => 'payment-data'
    },
    mutations: {
      'clear-nonce': () => {},
      'update-shipping': () => {},
      'update-payment': () => {}
    },
    actions: {
      'braintree/createBraintreeClient': () => {},
      'checkout/placeOrder': placeOrder
    }
  });
  jest.mocked(useStore).mockReturnValue(store as any);
  const wrapper = shallowMount(ExpressCheckoutButtons, { provide: { WindowObject: window } });

  return { wrapper, vm: wrapper.vm as any, placeOrder };
}

describe('address validation timing', () => {
  it('finishes authorization without starting address validation', async () => {
    const { wrapper, vm } = mountWithStore();

    await vm.onExpressCheckoutAuthorized({
      shippingDetails: address, paymentDetails: address, paymentMethod: 'paypal'
    });

    expect(mockValidateAddress).not.toHaveBeenCalled();
    wrapper.destroy();
  });

  it('submits the order only after the customer decision', async () => {
    const { wrapper, vm, placeOrder } = mountWithStore();
    let answer: (value: boolean) => void = () => {};
    mockValidateAddress.mockReturnValueOnce(new Promise<boolean>(resolve => { answer = resolve; }));

    const pending = vm.onPaymentSuccess();
    await Vue.nextTick();
    expect(mockValidateAddress).toHaveBeenCalledTimes(1);
    expect(placeOrder).not.toHaveBeenCalled();

    answer(true);
    await pending;
    expect(placeOrder).toHaveBeenCalledTimes(1);
    wrapper.destroy();
  });

  it('stops progress on a payment error', () => {
    const { wrapper } = mountWithStore();
    const onStop = jest.fn();
    EventBus.$on('notification-progress-stop', onStop);

    EventBus.$emit('payment_error_event', true);

    expect(onStop).toHaveBeenCalledTimes(1);
    EventBus.$off('notification-progress-stop', onStop);
    wrapper.destroy();
  });
});

describe('leaving the cart', () => {
  const onStop = jest.fn();
  const authorizedData = { shippingDetails: address, paymentDetails: address, paymentMethod: 'paypal' };

  beforeEach(() => {
    onStop.mockReset();
    EventBus.$on('notification-progress-stop', onStop);
  });

  afterEach(() => {
    EventBus.$off('notification-progress-stop', onStop);
  });

  it('cancels validation, stops progress and submits no order while the customer decision is pending', async () => {
    const { wrapper, vm, placeOrder } = mountWithStore();
    let settle: (value: boolean) => void = () => {};
    mockValidateAddress.mockReturnValueOnce(new Promise<boolean>(resolve => { settle = resolve; }));
    mockCancelValidation.mockImplementation(() => settle(false));

    await vm.onExpressCheckoutAuthorized(authorizedData);
    const pending = vm.onPaymentSuccess();
    wrapper.destroy();
    await pending;

    expect(mockCancelValidation).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('stops progress between authorization and payment success', async () => {
    const { wrapper, vm } = mountWithStore();

    await vm.onExpressCheckoutAuthorized(authorizedData);
    wrapper.destroy();

    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('does not start progress when authorization finishes after leaving', async () => {
    const { wrapper, vm } = mountWithStore();
    const onStart = jest.fn();
    EventBus.$on('notification-progress-start', onStart);

    wrapper.destroy();
    await vm.onExpressCheckoutAuthorized(authorizedData);

    expect(onStart).not.toHaveBeenCalled();
    EventBus.$off('notification-progress-start', onStart);
  });

  it('leaves progress of other operations alone when no checkout was started', () => {
    const { wrapper } = mountWithStore();

    wrapper.destroy();

    expect(onStop).not.toHaveBeenCalled();
  });

  it.each(['during', 'after'])('does not cancel or stop progress %s order submission', async (moment) => {
    const { wrapper, vm, placeOrder } = mountWithStore();
    let finishOrder: () => void = () => {};
    const submitted = new Promise<void>(resolve => {
      placeOrder.mockImplementationOnce(() => {
        resolve();
        return new Promise<void>(_resolve => { finishOrder = _resolve; });
      });
    });

    await vm.onExpressCheckoutAuthorized(authorizedData);
    const pending = vm.onPaymentSuccess();
    await submitted;

    if (moment === 'during') wrapper.destroy();
    finishOrder();
    await pending;
    if (moment === 'after') wrapper.destroy();

    expect(placeOrder).toHaveBeenCalledTimes(1);
    expect(mockCancelValidation).not.toHaveBeenCalled();
    expect(onStop).not.toHaveBeenCalled();
  });
});

it('keeps payment buttons inert while an order is in progress', async () => {
  const { wrapper, vm } = mountWithStore();
  let answer: (value: boolean) => void = () => {};
  mockValidateAddress.mockReturnValueOnce(new Promise<boolean>(resolve => { answer = resolve; }));
  const buttons = wrapper.find('._buttons');
  expect(buttons.attributes('inert')).toBeUndefined();

  const pending = vm.onPaymentSuccess();
  await Vue.nextTick();
  expect(buttons.attributes('inert')).toBeDefined();
  expect(buttons.attributes('aria-disabled')).toBe('true');
  expect(buttons.classes()).toContain('-inactive');

  answer(true);
  await pending;
  await Vue.nextTick();
  expect(buttons.attributes('inert')).toBeUndefined();
  wrapper.destroy();
});

it.each([['paypal', 'clear-nonce', 'payment_method_nonce'], ['amazon', 'clear-session', 'amazon_session_id']])(
  'requires current totals for %s before showing payment buttons and before consuming payment data',
  async (paymentMethod, clearPayment, paymentField) => {
    const placeOrder = jest.fn();
    const clearNonce = jest.fn();
    const clearSession = jest.fn();
    const notify = jest.fn();
    const store = new Vuex.Store({
      state: { user: { current: null }, cart: { cartItems: [], cartServerToken: 'quote', platformTotals: null, ready: true } },
      getters: {
        'cart/getPaymentTotals': state => state.cart.platformTotals,
        'cart/canStartExpressCheckout': state => state.cart.ready,
        'cart/isVirtualCart': () => true,
        'checkout/getPersonalDetails': () => ({}),
        'checkout/getShippingDetails': () => ({}),
        'checkout/getPaymentDetails': () => ({ paymentMethod }),
        'checkout/getPaymentMethods': () => [{ code: paymentMethod }],
        'braintree/braintreeClient': () => ({}),
        'braintree/paymentMethodNonce': () => 'payment-data',
        'amazon/session': () => 'payment-data'
      },
      mutations: { 'clear-nonce': clearNonce, 'clear-session': clearSession },
      actions: {
        'braintree/createBraintreeClient': () => {},
        'checkout/placeOrder': placeOrder,
        'notification/spawnNotification': notify
      }
    });
    jest.mocked(useStore).mockReturnValue(store as any);
    const onBegin = jest.fn();
    EventBus.$on(CartEvents.BEGIN_CHECKOUT, onBegin);
    const wrapper = shallowMount(ExpressCheckoutButtons, { provide: { WindowObject: window } });
    const vm = wrapper.vm as any;

    expect(wrapper.find('._buttons').isVisible()).toBe(false);
    const totals = { base_grand_total: 0, quote_currency_code: 'USD' };
    store.state.cart.platformTotals = totals;
    await Vue.nextTick();
    expect(wrapper.find('._buttons').isVisible()).toBe(true);
    expect(wrapper.find('._buttons').attributes('inert')).toBeUndefined();
    store.state.cart.ready = false;
    await Vue.nextTick();
    expect(wrapper.find('._buttons').isVisible()).toBe(true);
    expect(wrapper.find('._buttons').attributes('inert')).toBeDefined();
    expect(wrapper.find('._buttons').attributes('aria-disabled')).toBe('true');
    expect(onBegin).not.toHaveBeenCalled();
    store.state.cart.ready = true;
    await Vue.nextTick();
    expect(wrapper.find('._buttons').attributes('inert')).toBeUndefined();
    expect(onBegin).not.toHaveBeenCalled();
    vm.onPaymentStarted();
    expect(onBegin).toHaveBeenCalledWith(true);

    store.state.cart.platformTotals = null;
    await vm.onPaymentSuccess();
    expect(notify).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ type: 'warning' }));
    expect(placeOrder).not.toHaveBeenCalled();
    expect(clearNonce).not.toHaveBeenCalled();
    expect(clearSession).not.toHaveBeenCalled();

    store.state.cart.platformTotals = totals;
    await vm.onPaymentSuccess();
    expect(clearPayment === 'clear-nonce' ? clearNonce : clearSession).toHaveBeenCalledTimes(1);
    expect(placeOrder).toHaveBeenCalledWith(expect.anything(), { order: expect.objectContaining({
      addressInformation: expect.objectContaining({ payment_method_additional: { [paymentField]: 'payment-data' } }),
      paymentDetails: expect.objectContaining({ base_grand_total: 0, order_currency_code: 'USD' })
    }) });

    wrapper.destroy();
    EventBus.$off(CartEvents.BEGIN_CHECKOUT, onBegin);
  }
);
