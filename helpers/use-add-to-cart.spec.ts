import { ref } from 'vue';

import ServerError from 'src/modules/shared/types/server-error';

import { useAddToCart } from './use-add-to-cart';

const mockDispatch = jest.fn();

jest.mock('@vue-storefront/core/application-services', () => ({ useStore: () => ({ dispatch: mockDispatch }) }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({ setBundleProductOptionsAsync: () => ({}) }));
jest.mock('src/modules/customization-system', () => ({ filterCustomizationState: (state: unknown) => state }));
jest.mock('src/modules/shared', () => ({
  normalizeProductPurchaseFlow: (flow: unknown) => flow,
  ServerError: jest.requireActual('src/modules/shared/types/server-error').default
}));

const form = (existing?: object, waitForTotalsUpdate?: boolean) => useAddToCart(
  ref({ sku: 'mug' } as any), ref(1), ref([]), ref({}), ref(existing as any), undefined, undefined, waitForTotalsUpdate
);
const submit = (existing?: object) => form(existing).addToCartHandler();

describe('outcome of a submission', () => {
  beforeEach(() => mockDispatch.mockReset());

  it('throws the message of a product that the storefront rejected', async () => {
    const message = 'Product price is unknown, product cannot be added to the cart!';
    mockDispatch.mockResolvedValue({ clientNotifications: [{ type: 'error', message }] });

    await expect(submit()).rejects.toEqual(new ServerError(message));
  });

  it('waits for the add and ignores a second submission meanwhile', async () => {
    let confirm!: (result: unknown) => void;
    mockDispatch.mockReturnValue(new Promise(resolve => { confirm = resolve; }));
    const { addToCartHandler, isSubmitting } = form();
    const submitted = jest.fn();

    const adding = addToCartHandler().then(submitted);
    await addToCartHandler();

    expect(submitted).not.toHaveBeenCalled();
    expect(isSubmitting.value).toBe(true);
    expect(mockDispatch).toHaveBeenCalledTimes(1);

    confirm({ clientNotifications: [], savedItem: {} });
    await adding;

    expect(submitted).toHaveBeenCalledTimes(1);
    expect(isSubmitting.value).toBe(false);
  });

  it.each([
    ['add', undefined],
    ['edit', { sku: 'mug', extension_attributes: {} }]
  ])('passes the error of a failed %s to the form, which can submit again', async (_, existing) => {
    const error = new ServerError('Your cart is no longer available. Please add your items again.');
    mockDispatch.mockRejectedValue(error);
    const { addToCartHandler, isSubmitting } = form(existing);

    await expect(addToCartHandler()).rejects.toBe(error);
    expect(isSubmitting.value).toBe(false);
  });

  it('asks an edit to wait for the totals when the form needs them', async () => {
    mockDispatch.mockResolvedValue(undefined);

    await form({ sku: 'mug', extension_attributes: {} }, true).addToCartHandler();

    expect(mockDispatch).toHaveBeenCalledWith('cart/editItem', expect.objectContaining({ waitForTotalsUpdate: true }));
  });
});
