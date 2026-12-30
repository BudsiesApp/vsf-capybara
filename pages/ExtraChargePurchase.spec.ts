import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { i18nInjectionKey, routerInjectionKey, storeInjectionKey } from '@vue-storefront/core/application-services';

import ExtraChargePurchase from './ExtraChargePurchase.vue';

const mockAddToCart = jest.fn();

jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $once: jest.fn(), $off: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('src/modules/customization-system', () => ({
  updateProductProductionTimeCustomizationData: product => product,
  useAvailableCustomizations: () => ({}),
  useCustomizationState: () => ({ resetCustomizationState: () => {}, mergeCustomizationState: () => {} }),
  useCustomizationsBundleOptions: () => ({})
}));
jest.mock('src/modules/customization-system/helpers/get-customization-id-by-option-value-id', () => ({
  getCustomizationIdByOptionValueId: (_, id) => id === 'known' ? 'customization' : undefined
}));
jest.mock('src/modules/shared', () => ({ ServerError: class extends Error {} }));
jest.mock('theme/helpers/use-add-to-cart', () => ({ useAddToCart: () => ({ addToCartHandler: mockAddToCart }) }));

// The first item has no product details, because its product lookup failed
const cartItems = [
  { sku: 'extra', server_item_id: 1, extension_attributes: { plushie_id: '5' } },
  { sku: 'extra', server_item_id: 2, extension_attributes: { plushie_id: '6' } },
  { sku: 'upgrade', server_item_id: 3, extension_attributes: { plushie_id: '5' } }
];

const INCORRECT_LINK = 'Purchase link is incorrect.';
const GENERAL_ERROR = 'Something went wrong. Please try again.';

async function open (lookups: { product?: () => any, rush?: () => any } = {}, customizationValues = '{"known":{"qty":1}}') {
  mockAddToCart.mockReset().mockResolvedValue(undefined);
  const replace = jest.fn();
  const dispatch = jest.fn(async action => {
    if (action === 'product/loadProduct') return (lookups.product || (() => ({ sku: 'extra' })))();
    if (action === 'budsies/loadProductsRushAddons') return lookups.rush?.();
  });
  const wrapper = mount(ExtraChargePurchase, {
    propsData: { sku: 'extra', plushieId: '5', qty: '1', customizationValues },
    provide: {
      [storeInjectionKey as symbol]: {
        dispatch,
        getters: {
          'user/getIsSessionStarted': true,
          'cart/getCartItems': cartItems
        }
      },
      [routerInjectionKey as symbol]: { replace },
      [i18nInjectionKey as symbol]: { t: (key: string) => key }
    },
    mocks: { $t: (key: string) => key }
  });
  for (let i = 0; i < 10; i++) await nextTick();
  const cartWrites = dispatch.mock.calls.filter(([action]) => action.startsWith('cart/')).length + mockAddToCart.mock.calls.length;
  return { cartWrites, dispatch, message: wrapper.find('._message').text(), isLoading: wrapper.find('.loader').exists(), replace };
}

const fail = () => { throw new Error('failed'); };

describe('ExtraChargePurchase', () => {
  it.each([
    ['a rejected product lookup', { product: fail }, undefined, GENERAL_ERROR],
    ['a rejected rush lookup', { rush: fail }, undefined, GENERAL_ERROR],
    ['an absent product', { product: () => undefined }, undefined, INCORRECT_LINK],
    ['unknown details', {}, '{"unknown":{}}', INCORRECT_LINK],
    ['missing details', {}, '', INCORRECT_LINK]
  ])('explains %s without changing the cart', async (_, lookups, values, expected) => {
    const { cartWrites, isLoading, message, replace } = await open(lookups, values);
    expect(message).toBe(expected);
    expect(isLoading).toBe(false);
    expect(cartWrites).toBe(0);
    expect(replace).not.toHaveBeenCalled();
  });

  it('replaces the matching item and opens the cart after a successful lookup', async () => {
    const { cartWrites, dispatch, replace } = await open();
    expect(cartWrites).toBe(2);
    expect(dispatch).toHaveBeenCalledWith('cart/removeItem', { product: cartItems[0] });
    expect(dispatch.mock.calls.filter(([action]) => action === 'product/loadProduct')).toHaveLength(1);
    expect(replace).toHaveBeenCalledWith({ name: 'detailed-cart' });
  });
});
