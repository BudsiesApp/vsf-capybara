import { ref } from 'vue';

import ServerError from 'src/modules/shared/types/server-error';

import { useAddToCart } from './use-add-to-cart';

const mockDispatch = jest.fn();

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ dispatch: mockDispatch, getters: {} })
}));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: (key: string) => key } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({ setBundleProductOptionsAsync: () => ({}) }));
jest.mock('src/modules/customization-system', () => ({ filterCustomizationState: (state: unknown) => state }));
jest.mock('src/modules/shared', () => ({
  normalizeProductPurchaseFlow: (flow: unknown) => flow,
  ServerError: jest.requireActual('src/modules/shared/types/server-error').default
}));

const savedItem = { item_id: 1 };
const outOfStock = { type: 'error', message: 'The product is out of stock and cannot be added to the cart!' };
const unsafeQuantity = { type: 'warning', message: 'The system is not sure about the stock quantity (volatile).' };

function setUp () {
  return useAddToCart(ref({ sku: 'pet' } as any), ref(1), ref([]), ref({}), ref(undefined));
}

describe('adding a product to the cart', () => {
  it.each([
    ['the reason', [outOfStock], outOfStock.message],
    ['every reason', [{ type: 'error', message: 'No price.' }, { type: 'error', message: 'Broken.' }], 'No price. Broken.'],
    ['the reason without a warning', [unsafeQuantity, outOfStock], outOfStock.message],
    ['a general error without a reason', [], 'Something went wrong. Please try again.']
  ])('rejects with %s when the storefront does not add the product', async (_, clientNotifications, message) => {
    mockDispatch.mockResolvedValue({ clientNotifications });
    const { addToCartHandler, isSubmitting } = setUp();

    const error = await addToCartHandler().catch(reason => reason);

    expect(error).toBeInstanceOf(ServerError);
    expect(error.message).toBe(message);
    expect(isSubmitting.value).toBe(false);
  });

  it('accepts an added product with a warning', async () => {
    mockDispatch.mockResolvedValue({ clientNotifications: [unsafeQuantity], savedItem });

    await expect(setUp().addToCartHandler()).resolves.toBeUndefined();
  });
});
