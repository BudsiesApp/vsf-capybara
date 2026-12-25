import { mount } from '@vue/test-utils';

import ServerError from 'src/modules/shared/types/server-error';

import ExtraChargePurchase from './ExtraChargePurchase.vue';

const mockAddToCart = jest.fn();
const mockReplace = jest.fn();
let mockDispatch: (action: string) => unknown;
const mockStore = {
  getters: {
    'cart/getCartItems': [{ is_alteration_product: true, sku: 'charge', extension_attributes: { plushie_id: '7' } }],
    'user/getIsSessionStarted': true,
    'product/getProductBySkuDictionary': { charge: { sku: 'charge', customizations: [] } }
  },
  dispatch: jest.fn(async (action: string) => mockDispatch(action))
};

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => mockStore,
  useRouter: () => ({ replace: mockReplace }),
  useI18n: () => ({ t: (text: string) => text })
}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $once: jest.fn(), $off: jest.fn() }
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('storefront-query-builder', () => ({ SearchQuery: class { public applyFilter () { return this; } } }));
jest.mock('src/modules/customization-system', () => ({
  updateProductProductionTimeCustomizationData: (product: unknown) => product,
  useAvailableCustomizations: () => ({ availableOptionValues: { value: [] } }),
  useCustomizationState: () => ({
    selectedOptionValuesIds: { value: [] },
    customizationOptionValue: { value: {} },
    customizationQuantity: { value: {} },
    customizationState: { value: [] },
    updateCustomizationOptionValue: jest.fn(),
    resetCustomizationState: jest.fn(),
    mergeCustomizationState: jest.fn()
  }),
  useCustomizationsBundleOptions: () => ({ bundleOptions: { value: {} } })
}));
jest.mock('src/modules/customization-system/helpers/get-customization-id-by-option-value-id', () => ({
  getCustomizationIdByOptionValueId: () => 'customization'
}));
jest.mock('theme/helpers/use-add-to-cart', () => ({ useAddToCart: () => ({ addToCartHandler: mockAddToCart }) }));

async function purchase () {
  const wrapper = mount(ExtraChargePurchase, {
    propsData: { sku: 'charge', plushieId: '7', qty: '1', customizationValues: '{"option":{"qty":1}}' },
    mocks: { $t: (text: string) => text }
  });
  for (let i = 0; i < 20; i++) await new Promise(resolve => setTimeout(resolve, 0));

  return wrapper;
}

describe('purchase link of an extra charge', () => {
  beforeEach(() => {
    mockDispatch = () => ({ sku: 'charge', customizations: [] });
    mockAddToCart.mockReset().mockResolvedValue(true);
    mockReplace.mockClear();
  });

  it('opens the cart after the alteration was replaced', async () => {
    await purchase();

    expect(mockAddToCart).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it('adds nothing when the alteration was not removed', async () => {
    mockDispatch = (action) => { if (action === 'cart/removeItem') throw new Error('Rejected'); return { sku: 'charge', customizations: [] }; };

    const wrapper = await purchase();

    expect(wrapper.text()).toContain('Sorry, we were unable to update your cart');
    expect(mockAddToCart).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it.each([
    'Something went wrong. Please try again.',
    'Your cart is no longer available. Please add your items again.'
  ])('stays on the page with the message of a failed add: %s', async (message) => {
    mockAddToCart.mockRejectedValue(new ServerError(message));

    const wrapper = await purchase();

    expect(wrapper.text()).toContain(message);
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
