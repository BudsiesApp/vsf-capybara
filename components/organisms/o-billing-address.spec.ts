import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import { mount, Wrapper } from '@vue/test-utils';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';

import OBillingAddress from './o-billing-address.vue';

jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $emit: jest.fn(), $off: jest.fn(), $on: jest.fn() }
}));
let mockApplicationStore: Store<any>;
jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => mockApplicationStore,
  useI18n: () => ({ t: (key: string) => key })
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/checkout', () => ({
  CHECKOUT_UPDATE_PAYMENT_DETAILS_MUTATION: 'checkout/updatePaymentDetails'
}));
jest.mock('@vue-storefront/core/additional-content', () => ({
  AdditionalContentOutlet: { PRIVACY_POLICY_LINKS: 'privacy-policy-links' },
  useAdditionalContent: () => []
}));
jest.mock('@storefront-ui/vue', () => ({
  SfInput: { render: (h) => h('input') },
  SfButton: {
    props: ['disabled'],
    render (h) {
      return h('button', { attrs: { disabled: this.disabled }, on: this.$listeners }, this.$slots.default);
    }
  },
  SfHeading: {
    props: ['title'],
    render (h) {
      return h('h3', { attrs: { tabindex: -1 } }, this.title);
    }
  },
  SfCheckbox: {
    props: ['disabled'],
    render (h) {
      return h('input', { attrs: { type: 'checkbox', disabled: this.disabled } });
    }
  }
}));
jest.mock('vee-validate', () => ({
  ValidationObserver: {
    render (h) {
      return h('div', this.$slots.default);
    }
  }
}));
jest.mock('theme/helpers', () => ({ createSmoothscroll: jest.fn() }));
const mockValidateForm = jest.fn();
jest.mock('theme/helpers/use-form-validation', () => ({
  getFieldAnchorName: (field: string) => field,
  useFormValidation: () => ({ validateAndGoToFirstError: () => mockValidateForm() })
}));
jest.mock('theme/components/molecules/m-multiselect', () => ({ render: (h) => h('div') }));
jest.mock('./o-base-address-form.vue', () => ({
  __esModule: true,
  default: {
    name: 'OBaseAddressForm',
    props: ['value', 'isFormFieldsDisabled'],
    render: (h) => h('div')
  }
}));
const mockValidateAddress = jest.fn();
jest.mock('src/modules/address', () => {
  const { ref } = jest.requireActual('vue');

  return {
    useAddressValidation: () => ({
      validateAddress: () => mockValidateAddress(),
      isValidating: ref(false),
      completeValidation: jest.fn()
    })
  };
});
jest.mock('src/modules/persisted-customer-data', () => ({
  PERSISTED_CUSTOMER_FIRST_NAME: 'persisted/firstName',
  PERSISTED_CUSTOMER_LAST_NAME: 'persisted/lastName',
  PERSISTED_CUSTOMER_PHONE_NUMBER: 'persisted/phoneNumber',
  PERSISTED_CUSTOMER_VAT_ID: 'persisted/vatId',
  SET_PERSISTED_CUSTOMER_FIRST_NAME: 'persisted/set',
  SET_PERSISTED_CUSTOMER_LAST_NAME: 'persisted/set',
  SET_PERSISTED_CUSTOMER_PHONE_NUMBER: 'persisted/set',
  SET_PERSISTED_CUSTOMER_BILLING_ADDRESS: 'persisted/set',
  SET_PERSISTED_CUSTOMER_VAT_ID: 'persisted/set'
}));

Vue.use(Vuex);

const paymentDetails = {
  firstName: 'Jane',
  lastName: 'Doe',
  country: 'US',
  state: '',
  region_id: 43,
  city: 'Albany',
  streetAddress: '2 Side St',
  apartmentNumber: '',
  zipCode: '12207',
  phoneNumber: '1',
  vat_id: '',
  company: '',
  paymentMethod: 'checkmo'
};
const flushPromises = () => new Promise((resolve) => setTimeout(resolve));

function createDeferred () {
  let resolve!: (value?: unknown) => void;
  const promise = new Promise((_resolve) => { resolve = _resolve; });

  return { promise, resolve };
}

function createStore () {
  const saves: unknown[] = [];
  const responses: unknown[] = [];
  const save = jest.fn(async (_: unknown, payload: unknown) => {
    saves.push(payload);

    return responses.length ? responses.shift() : { resultCode: 200, result: {} };
  });
  const store: Store<any> = new Vuex.Store({
    state: {
      checkout: {
        paymentDetails: { ...paymentDetails },
        // Another city, so that the form doesn't start as a copy of the shipping address.
        shippingDetails: { ...paymentDetails, city: 'New York' }
      },
      user: { current: null }
    },
    getters: {
      'checkout/getPaymentDetails': (state) => state.checkout.paymentDetails,
      'checkout/getPaymentMethods': () => [{ code: 'checkmo' }],
      'cart/isVirtualCart': () => false,
      'cart/getCartItems': () => [],
      'persisted/firstName': () => undefined,
      'persisted/lastName': () => undefined,
      'persisted/phoneNumber': () => undefined,
      'persisted/vatId': () => undefined
    },
    mutations: {
      'checkout/updatePaymentDetails' (state, update) {
        state.checkout.paymentDetails = { ...state.checkout.paymentDetails, ...update };
      },
      'persisted/set': () => undefined
    },
    actions: {
      'cart/waitForIdle': () => undefined,
      'cart/fetchTotals': save
    }
  });
  mockApplicationStore = store;

  return { store, saves, responses, save };
}

function mountBilling (store: Store<any>): Wrapper<any> {
  return mount(OBillingAddress, { store, propsData: { isActive: true }, mocks: { $t: (key: string) => key } });
}

const findButton = (wrapper: Wrapper<any>): Wrapper<any> => wrapper.findAll('button')
  .filter((button) => button.text() === 'Go review the order').at(0);

async function goToReview (wrapper: Wrapper<any>): Promise<void> {
  await findButton(wrapper).trigger('click');
  await flushPromises();
}

const findError = (wrapper: Wrapper<any>): Wrapper<any> => wrapper.find('.form__save-error');

const reviewOpenings = (): unknown[][] => (EventBus.$emit as jest.Mock).mock.calls
  .filter(([eventName]) => eventName === 'checkout-after-paymentDetails');

describe('OBillingAddress', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockValidateForm.mockResolvedValue(true);
    mockValidateAddress.mockResolvedValue(true);
  });

  it('saves once with the billing address before Review opens', async () => {
    const { store, saves } = createStore();
    const wrapper = mountBilling(store);
    await flushPromises();
    expect(saves).toHaveLength(0);

    await goToReview(wrapper);

    expect(saves).toEqual([expect.objectContaining({ requiresSave: true })]);
    expect(reviewOpenings()).toHaveLength(1);
  });

  it('keeps the step and shows the error of a failed save until a retry succeeds', async () => {
    const { store, responses } = createStore();
    const wrapper = mountBilling(store);
    responses.push({ resultCode: 400, result: 'First Name is not valid!' });

    await goToReview(wrapper);

    expect(findError(wrapper).text()).toBe('First Name is not valid!');
    expect(findError(wrapper).attributes('role')).toBe('alert');
    expect(reviewOpenings()).toHaveLength(0);

    await goToReview(wrapper);

    expect(findError(wrapper).exists()).toBe(false);
    expect(reviewOpenings()).toHaveLength(1);
  });

  it('opens Review without an error when the shipping method no longer exists', async () => {
    const { store, responses } = createStore();
    const wrapper = mountBilling(store);
    responses.push({ resultCode: 404, result: 'Carrier with such method not found' });

    await goToReview(wrapper);

    expect(findError(wrapper).exists()).toBe(false);
    expect(reviewOpenings()).toHaveLength(1);
  });

  it('hands over the payment method that the response left in the store', async () => {
    const { store, save } = createStore();
    save.mockImplementationOnce(async () => {
      store.state.checkout.paymentDetails = { ...store.state.checkout.paymentDetails, paymentMethod: 'braintree' };

      return { resultCode: 200, result: {} };
    });
    const wrapper = mountBilling(store);

    await goToReview(wrapper);

    expect(reviewOpenings()[0][1]).toMatchObject({ city: 'Albany', paymentMethod: 'braintree' });
  });

  it('locks the address and the button during the save', async () => {
    const { store, save } = createStore();
    const pending = createDeferred();
    save.mockImplementationOnce(() => pending.promise as any);
    const wrapper = mountBilling(store);
    const addressForm = wrapper.findComponent({ name: 'OBaseAddressForm' });

    await goToReview(wrapper);

    expect(findButton(wrapper).attributes('disabled')).toBeDefined();
    expect(addressForm.props('isFormFieldsDisabled')).toBe(true);
    expect(wrapper.find('input[type="checkbox"]').attributes('disabled')).toBeDefined();
    await (wrapper.vm as any).onGoReviewButtonClicked();
    expect(save).toHaveBeenCalledTimes(1);

    pending.resolve({ resultCode: 200 });
    await flushPromises();

    expect(findButton(wrapper).attributes('disabled')).toBeUndefined();
  });

  it.each([
    ['form validation', mockValidateForm, 0],
    ['address validation', mockValidateAddress, 0],
    ['the save', undefined, 1]
  ])('does not open Review after the shopper left during %s', async (_, validation, saveCount) => {
    const { store, save } = createStore();
    const pending = createDeferred();
    if (validation) validation.mockImplementationOnce(() => pending.promise);
    else save.mockImplementationOnce(() => pending.promise as any);
    // The shipping address is not copied, so the billing address is validated.
    const wrapper = mountBilling(store);
    wrapper.setData({ sendToShippingAddress: false });

    await goToReview(wrapper);
    wrapper.destroy();
    pending.resolve(validation ? true : { resultCode: 200 });
    await flushPromises();

    expect(save).toHaveBeenCalledTimes(saveCount);
    expect(reviewOpenings()).toHaveLength(0);
  });
});
