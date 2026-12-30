import { useCheckoutAddressSave } from './use-checkout-address-save';

const mockDispatch = jest.fn();
const mockGetters = {
  'cart/isShippingMethodsLookupOutdated': false
};
jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ dispatch: (...args) => mockDispatch(...args), getters: mockGetters }),
  useI18n: () => ({ t: (key: string) => key })
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));

const defaultMessage = 'Something went wrong. Please try again.';
const missingMethodMessage =
  'The selected shipping method is no longer available. Press Continue to payment to load the current methods.';
const isStepLeft = () => false;

describe('useCheckoutAddressSave', () => {
  beforeEach(() => {
    mockDispatch.mockReset();
    mockGetters['cart/isShippingMethodsLookupOutdated'] = false;
  });

  it.each([
    ['success', { resultCode: 200, result: {} }, 'saved', ''],
    ['missing shipping method', { resultCode: 404, result: 'Carrier with such method not found' }, 'methodMissing', missingMethodMessage],
    ['lost cart', { resultCode: 404, result: 'No such entity with cartId = 1' }, 'failed', defaultMessage],
    ['rejected address', { resultCode: 400, result: 'First Name is not valid!' }, 'failed', 'First Name is not valid!'],
    ['rejection without a message', { resultCode: 400, result: { code: 1 } }, 'failed', defaultMessage],
    ['server failure with a technical message', { resultCode: 500, result: 'SQLSTATE[HY000]' }, 'failed', defaultMessage],
    ['no task', undefined, 'failed', defaultMessage]
  ])('reports a %s', async (_, task, result, errorMessage) => {
    mockDispatch.mockImplementation(async (action: string) => action === 'cart/fetchTotals' ? task : undefined);
    const { saveAddress } = useCheckoutAddressSave();

    await expect(saveAddress({ isStepLeft })).resolves.toEqual({ result, errorMessage });
  });

  it('reports a network failure', async () => {
    mockDispatch.mockImplementation(async (action: string) => {
      if (action === 'cart/fetchTotals') throw new Error('offline');
    });
    const { saveAddress } = useCheckoutAddressSave();

    await expect(saveAddress({ isStepLeft })).resolves.toEqual({ result: 'failed', errorMessage: defaultMessage });
  });

  it.each([
    ['looks up and saves', true, true, 'cart/syncTotals'],
    ['only saves a current lookup', true, false, 'cart/fetchTotals'],
    ['only saves when no lookup is allowed', false, true, 'cart/fetchTotals']
  ])('clears the error, waits for running work and %s', async (_, allowLookup, isOutdated, action) => {
    mockGetters['cart/isShippingMethodsLookupOutdated'] = isOutdated;
    let finishEarlierWork: () => void = () => {};
    mockDispatch.mockImplementationOnce(() => new Promise<void>(resolve => { finishEarlierWork = resolve; }));
    const { saveAddress, saveError } = useCheckoutAddressSave();
    saveError.value = 'earlier error';

    const pending = saveAddress({ isStepLeft, allowLookup });

    expect(saveError.value).toBe('');
    expect(mockDispatch.mock.calls).toEqual([['cart/waitForIdle']]);

    finishEarlierWork();
    await pending;

    expect(mockDispatch).toHaveBeenLastCalledWith(action, expect.anything());
    // A totals read must not pass for a save.
    if (action === 'cart/fetchTotals') expect(mockDispatch.mock.calls[1][1]).toMatchObject({ requiresSave: true });
  });

  it('saves nothing when the step was left while waiting', async () => {
    const { saveAddress } = useCheckoutAddressSave();

    await expect(saveAddress({ isStepLeft: () => true })).resolves.toBeUndefined();
    expect(mockDispatch.mock.calls).toEqual([['cart/waitForIdle']]);
  });
});
