import { ref } from 'vue';

import { useExistingCartItem } from './use-existing-cart-item';

const mockCharge = { sku: 'charge', extension_attributes: { plushie_id: '5' } };
const mockUpgrade = { sku: 'upgrade', extension_attributes: { plushie_id: '5' } };

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ getters: { 'cart/getCartItems': [mockCharge, mockUpgrade] } })
}));
jest.mock('src/modules/customization-system', () => ({
  updateCartItemProductionTimeCustomizationState: (item: unknown) => item
}));

describe('existing cart item of a plushie', () => {
  it.each([
    ['the product with the SKU', 'upgrade', mockUpgrade],
    ['nothing when only other products are in the cart', 'another', undefined],
    ['the first product without a SKU', undefined, mockCharge]
  ])('finds %s', (_, sku, item) => {
    expect(useExistingCartItem(ref('5'), ref(sku)).existingCartItem.value).toEqual(item);
  });
});
