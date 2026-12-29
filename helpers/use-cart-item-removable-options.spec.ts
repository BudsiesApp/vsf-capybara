import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, ref } from 'vue';

import { useCartItemRemovableOptions } from './use-cart-item-removable-options';

const mockAddToCart = jest.fn();
let mockSentState: { value: { value: unknown }[] };

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ dispatch: jest.fn(), getters: { 'product/getProductBySkuDictionary': {} } })
}));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: (text: string) => text } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('src/modules/shared', () => ({ CartEvents: {} }));
jest.mock('src/modules/customization-system', () => ({
  getOptionValueId: (value: any) => value.id || value,
  toOptionValueArray: jest.requireActual('src/modules/customization-system/helpers/to-option-value-array').toOptionValueArray,
  isFileUploadValue: () => false,
  useAvailableCustomizations: () => ({
    availableCustomization: { value: { extras: { allowRemovingFromCart: true } } },
    availableOptionValues: { value: [] },
    removeUnavailableOptionValues: () => ({})
  }),
  useCustomizationsBundleOptions: () => ({ bundleOptions: { value: {} } }),
  useCustomizationState: jest.requireActual('src/modules/customization-system/composables/use-customization-state').useCustomizationState
}));
jest.mock('./get-cart-item-option-error-message', () => ({ getCartItemOptionErrorMessage: () => 'message' }));
jest.mock('./use-add-to-cart', () => ({
  useAddToCart: (_product: unknown, _quantity: unknown, customizationState: typeof mockSentState) => {
    mockSentState = customizationState;
    return { addToCartHandler: mockAddToCart };
  }
}));

const line = (name: string, extras: string[]): any => ({
  extension_attributes: {
    customization_state: [{ customization_id: 'name', value: name }, { customization_id: 'extras', value: extras }]
  },
  customizations: [{ optionData: { values: [{ id: 'bean' }, { id: 'heart' }] } }]
});

async function mountRow (cartItem: any) {
  const item = ref<any>(cartItem);
  let row!: ReturnType<typeof useCartItemRemovableOptions>;
  mount(defineComponent({
    setup () {
      row = useCartItemRemovableOptions(item);
      return () => null;
    }
  }));
  await nextTick();

  return { item, row };
}

const sent = () => mockSentState.value.map((state) => state.value);
const extras = { customizationId: 'extras', optionValue: 'bean' };

describe('options of a cart line', () => {
  beforeEach(() => mockAddToCart.mockReset());

  it('shows the selections that changed outside the row and edits those', async () => {
    const { item, row } = await mountRow(line('Rex', ['bean', 'heart']));

    item.value = line('Max', ['bean', 'heart']);
    await nextTick();

    expect(row.initialCustomizationState.value[0].value).toBe('Max');

    await row.removeOption(extras);

    expect(sent()).toEqual(['Max', ['heart']]);
  });

  it('keeps Restore after its own edit and a quantity change, without changing the line', async () => {
    const { item, row } = await mountRow(line('Rex', ['heart', 'bean']));

    await row.removeOption(extras);
    item.value = line('Rex', ['heart']);
    await nextTick();
    item.value = { ...line('Rex', ['heart']), qty: 2 };
    await nextTick();

    expect(row.removableOptions.value.bean).toBe(true);

    await row.restoreOption(extras);

    expect(sent()).toEqual(['Rex', ['heart', 'bean']]);
    expect(item.value.extension_attributes.customization_state[1].value).toEqual(['heart']);
  });

  it('keeps Restore after a rejected restore, so that the shopper can try again', async () => {
    const { item, row } = await mountRow(line('Rex', ['heart', 'bean']));
    await row.removeOption(extras);
    item.value = line('Rex', ['heart']);
    await nextTick();
    mockAddToCart.mockRejectedValueOnce(new Error('rejected'));

    await row.restoreOption(extras);

    expect(row.removableOptions.value.bean).toBe(true);
    expect(sent()).toEqual(['Rex', ['heart']]);

    await row.restoreOption(extras);

    expect(sent()).toEqual(['Rex', ['heart', 'bean']]);
  });

  it('shows the option as before after a rejected removal', async () => {
    const { row } = await mountRow(line('Rex', ['bean', 'heart']));
    mockAddToCart.mockRejectedValueOnce(new Error('rejected'));

    await row.removeOption(extras);

    expect(row.removableOptions.value.bean).toBe(false);
    expect(sent()).toEqual(['Rex', ['bean', 'heart']]);
  });

  it('shows the option as removed when Magento saved a removal whose response was lost', async () => {
    const { item, row } = await mountRow(line('Rex', ['bean', 'heart']));
    mockAddToCart.mockImplementationOnce(async () => {
      item.value = line('Rex', ['heart']);
      await nextTick();
      throw new Error('lost');
    });

    await row.removeOption(extras);

    expect(row.initialCustomizationState.value[1].value).toEqual(['heart']);
    expect(sent()).toEqual(['Rex', ['heart']]);
  });
});
