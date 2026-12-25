import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, ref } from 'vue';

import { useCartItemRemovableOptions } from './use-cart-item-removable-options';

const mockAddToCart = jest.fn();
const mockStore = { dispatch: jest.fn(), getters: { 'product/getProductBySkuDictionary': {} } };
const mockEmit = jest.fn();

jest.mock('@vue-storefront/core/application-services', () => ({ useStore: () => mockStore }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $emit: (...args: unknown[]) => mockEmit(...args) }
}));
jest.mock('src/modules/shared', () => ({ CartEvents: {} }));
jest.mock('src/modules/customization-system', () => ({
  getOptionValueId: (value: string) => value,
  toOptionValueArray: jest.requireActual('src/modules/customization-system/helpers/to-option-value-array').toOptionValueArray,
  isFileUploadValue: () => false,
  useAvailableCustomizations: () => ({
    availableCustomization: { value: {} },
    availableOptionValues: { value: [] },
    removeUnavailableOptionValues: () => ({})
  }),
  useCustomizationsBundleOptions: () => ({ bundleOptions: { value: {} } }),
  useCustomizationState: jest.requireActual('src/modules/customization-system/composables/use-customization-state').useCustomizationState
}));
jest.mock('./get-cart-item-option-error-message', () => ({ getCartItemOptionErrorMessage: () => 'message' }));
let mockSentState: { value: { value: unknown }[] };
jest.mock('./use-add-to-cart', () => ({
  useAddToCart: (_product: unknown, _quantity: unknown, customizationState: typeof mockSentState) => {
    mockSentState = customizationState;
    return { addToCartHandler: mockAddToCart };
  }
}));

function composable () {
  const item = ref<any>({
    extension_attributes: {},
    customizations: [{ optionData: { values: [{ id: 'option', sku: 'UPGRADE' }] } }]
  });

  let result: ReturnType<typeof useCartItemRemovableOptions> | undefined;
  mount(defineComponent({
    setup () {
      result = useCartItemRemovableOptions(item);
      return () => null;
    }
  }));

  return result as ReturnType<typeof useCartItemRemovableOptions>;
}

describe('upgrade removed from a cart line', () => {
  beforeEach(() => jest.clearAllMocks());

  const removeUpgrade = () => composable().removeOption({ customizationId: 'c', optionValue: 'option' });

  it('is reported after the confirmed edit', async () => {
    mockAddToCart.mockResolvedValue(true);

    await removeUpgrade();

    expect(mockEmit).toHaveBeenCalledTimes(1);
  });

  it('shows one error and no event after a rejected edit', async () => {
    mockAddToCart.mockRejectedValue(new Error('no'));

    await removeUpgrade();

    expect(mockEmit).not.toHaveBeenCalled();
    expect(mockStore.dispatch).toHaveBeenCalledTimes(1);
  });
});

describe('row whose line another tab changed', () => {
  const values = [{ id: 'small' }, { id: 'large' }, { id: 'upgrade', sku: 'UPGRADE' }];
  const line = (size: string, itemId: number): any => ({
    server_item_id: itemId,
    extension_attributes: {
      customization_state: [{ customization_id: 'size', value: size }, { customization_id: 'extras', value: ['upgrade'] }]
    },
    customizations: [{ optionData: { values } }]
  });

  function mountRow () {
    const item = ref<any>(line('small', 1));
    let row: ReturnType<typeof useCartItemRemovableOptions> | undefined;
    mount(defineComponent({
      setup () {
        row = useCartItemRemovableOptions(item);
        return () => null;
      }
    }));

    return { item, row: row as ReturnType<typeof useCartItemRemovableOptions> };
  }

  const sent = () => mockSentState.value.map((state) => state.value);

  beforeEach(() => jest.clearAllMocks());

  it('shows the saved selections and changes only the removed option of them', async () => {
    mockAddToCart.mockImplementation(async () => { expect(sent()).toEqual(['large']); return true; });
    const { item, row } = mountRow();
    await nextTick();

    item.value = line('large', 2);
    await nextTick();
    expect(row.initialCustomizationState.value.map((state) => state.value)).toEqual(['large', ['upgrade']]);

    await row.removeOption({ customizationId: 'extras', optionValue: 'upgrade' });

    expect(mockAddToCart).toHaveBeenCalledTimes(1);
  });
});
