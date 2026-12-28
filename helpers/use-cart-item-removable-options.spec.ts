import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, ref } from 'vue';

import { useCartItemRemovableOptions } from './use-cart-item-removable-options';

const mockUpdateCartItem = jest.fn();

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ getters: { 'product/getProductBySkuDictionary': { bundle: {} } }, dispatch: jest.fn() })
}));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: value => value } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ $emit: jest.fn() }));
jest.mock('src/modules/shared', () => ({ CartEvents: {} }));
jest.mock('src/modules/customization-system', () => {
  const base = 'src/modules/customization-system';

  return {
    ...jest.requireActual(`${base}/composables/use-available-customizations`),
    ...jest.requireActual(`${base}/composables/use-customizations-bundle-options`),
    ...jest.requireActual(`${base}/composables/use-customization-state`),
    ...jest.requireActual(`${base}/helpers/get-option-value-id`),
    ...jest.requireActual(`${base}/helpers/to-option-value-array`),
    ...jest.requireActual(`${base}/types/is-file-upload-value.typeguard`)
  };
});
jest.mock('./use-add-to-cart', () => ({
  useAddToCart: (product, quantity, customizationState, bundleOptions) => ({
    addToCartHandler: () => mockUpdateCartItem({
      states: Object.fromEntries(customizationState.value.map(item => [item.customization_id, item.value])),
      selections: Object.values<any>(bundleOptions.value).flatMap(option => option.option_selections).sort()
    })
  })
}));
jest.mock('./get-cart-item-option-error-message', () => ({ getCartItemOptionErrorMessage: () => 'error' }));

function value (id: string, extra: object = {}) {
  return { id, bundleOptionItemId: Number(id), sn: Number(id), isEnabled: true, isDefault: false, ...extra };
}

function customization (id: string, bundleOptionId: number, values: object[], extra: object = {}) {
  return {
    id,
    bundleOptionId,
    sn: bundleOptionId,
    isEnabled: true,
    allowRemovingFromCart: true,
    type: 'option',
    optionData: { displayWidget: 'checkbox', values },
    ...extra
  };
}

function rule (...ids: string[]) {
  return { availabilityRules: { forActivatedOptionValueIds: ids } };
}

async function setup (customizations: object[], state: Record<string, string[]>) {
  const cartItem = ref<any>({
    sku: 'bundle',
    qty: 1,
    customizations,
    extension_attributes: {
      customization_state: Object.entries(state)
        .map(([customization_id, value]) => ({ customization_id, value }))
    }
  });
  let result!: ReturnType<typeof useCartItemRemovableOptions>;

  mount(defineComponent({
    setup () {
      result = useCartItemRemovableOptions(cartItem);

      return {};
    },
    render: h => h('div')
  }));

  await nextTick();

  return result;
}

const lastUpdate = () => mockUpdateCartItem.mock.calls[mockUpdateCartItem.mock.calls.length - 1][0];

describe('useCartItemRemovableOptions with unavailable selections', () => {
  const addons = [customization('addons', 1, [value('1'), value('2', { isEnabled: false }), value('3')])];

  beforeEach(() => mockUpdateCartItem.mockReset().mockResolvedValue(undefined));

  it('keeps a disabled addon selected and removable until an action', async () => {
    const { removableOptions, removedOptions } = await setup([
      ...addons,
      customization('color', 2, [value('4')], rule('1'))
    ], { addons: ['1', '2'], color: ['4'] });

    expect(removableOptions.value).toEqual({ 1: false, 2: false, 4: false });
    expect(removedOptions.value).toEqual({ addons: [], color: [] });
    expect(mockUpdateCartItem).not.toHaveBeenCalled();
  });

  it('removes a disabled addon together with another one and does not restore it', async () => {
    const { removableOptions, removeOption, restoreOption } = await setup(addons, { addons: ['1', '2'] });

    await removeOption({ customizationId: 'addons', optionValue: '1' });

    expect(lastUpdate()).toEqual({ states: {}, selections: [] });

    await restoreOption({ customizationId: 'addons', optionValue: '1' });

    expect(lastUpdate()).toEqual({ states: { addons: ['1'] }, selections: [1] });
    expect(removableOptions.value).toEqual({ 1: false });
  });

  it('returns all previous selections when a removal is rejected', async () => {
    mockUpdateCartItem.mockRejectedValue(new Error('rejected'));
    const { removedOptions, removeOption } = await setup(addons, { addons: ['1', '2'] });

    await removeOption({ customizationId: 'addons', optionValue: '1' });

    expect(removedOptions.value).toEqual({ addons: [] });
  });

  it('follows availability rules that name own selections, not the ones naming only foreign values', async () => {
    const { removeOption, restoreOption } = await setup([
      customization('toeBeans', 1, [value('1', rule('90'))]),
      customization('color', 2, [value('2')], rule('1', '91')),
      customization('other', 3, [value('3')])
    ], { toeBeans: ['1'], color: ['2'], other: ['3'] });

    await removeOption({ customizationId: 'other', optionValue: '3' });

    expect(lastUpdate()).toEqual({ states: { toeBeans: ['1'], color: ['2'] }, selections: [1, 2] });

    await removeOption({ customizationId: 'toeBeans', optionValue: '1' });

    expect(lastUpdate()).toEqual({ states: {}, selections: [] });

    await restoreOption({ customizationId: 'toeBeans', optionValue: '1' });

    expect(lastUpdate()).toEqual({ states: { toeBeans: ['1'], color: ['2'] }, selections: [1, 2] });
  });
});
