import Vue, { computed, ref } from 'vue';
import { mount, Wrapper } from '@vue/test-utils';
import CartItem from '@vue-storefront/core/modules/cart/types/CartItem';
import { OptionType, PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID } from 'src/modules/customization-system';
import AlterationProductForm from './alteration-product-form.vue';

const mockExistingCartItem = ref<CartItem | undefined>();
const mockSecondExistingCartItem = ref<CartItem | undefined>();
const mockIsCartLocked = ref(false);
const mockDispatch = jest.fn();
const mockAddToCartHandler = jest.fn().mockResolvedValue(undefined);
const mockValidate = jest.fn().mockResolvedValue(true);
const mockPush = jest.fn();
let mockCartItemSku: { value?: string } | undefined;

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({
    dispatch: mockDispatch,
    getters: { get 'cart/isCartLocked' () { return mockIsCartLocked.value; } }
  }),
  useRouter: () => ({ push: mockPush }),
  useI18n: () => ({ t: value => value })
}));
jest.mock('@vue-storefront/core/i18n', () => ({
  __esModule: true,
  default: { t: value => value }
}));
jest.mock('@storefront-ui/vue', () => ({
  SfButton: {
    props: ['disabled'],
    render (h) {
      return h('button', { attrs: { disabled: this.disabled, type: 'submit' } }, this.$slots.default);
    }
  },
  SfChevron: {},
  SfHeading: {}
}));
jest.mock('vee-validate', () => ({
  ValidationObserver: {
    render (h) {
      return h('form', { on: this.$listeners }, this.$scopedSlots.default({ errors: {} }));
    }
  }
}));
jest.mock('theme/helpers/use-add-to-cart', () => ({
  useAddToCart: () => ({ addToCartHandler: mockAddToCartHandler, isSubmitting: ref(false) })
}));
jest.mock('theme/helpers/use-existing-cart-item', () => ({
  useExistingCartItem: (plushieId, sku) => {
    mockCartItemSku = sku;

    return { existingCartItem: plushieId.value === 'two' ? mockSecondExistingCartItem : mockExistingCartItem };
  }
}));
jest.mock('theme/helpers/use-alteration-product-customizations', () => ({
  useAlterationProductCustomizations: () => ({
    customizationsFilter: () => true,
    orderItemSelectedOptionValueIds: ref([]),
    orderItemOptionValue: ref({}),
    optionValuesFilter: () => true
  })
}));
jest.mock('theme/helpers/use-order-item-and-alteration-product-mapping', () => ({
  useOrderItemAndAlterationProductMapping: () => ({})
}));
jest.mock('theme/helpers/use-collapsed-customizations-view', () => ({
  useCollapsedCustomizationsView: () => ({
    collapsedViewItemsByCustomization: ref({
      upgrades: { isCustomizationFullyHidden: false, hiddenOptionValues: {} }
    }),
    hasMore: ref(false)
  })
}));
jest.mock('theme/helpers/use-form-validation', () => ({
  getNestedFormRefs: () => ({}),
  useFormValidation: () => ({ validateAndGoToFirstError: mockValidate, goToFieldByName: jest.fn() })
}));
jest.mock('theme/helpers/use-rendered-order-template-refs', () => ({
  useRenderedOrderTemplateRefs: () => ({ templateRef: ref(null), getRefsInRenderedOrder: () => [] })
}));
jest.mock('theme/components/customization-system/customization-option.vue', () => ({
  name: 'CustomizationOption',
  props: ['customization', 'value', 'isDisabled'],
  render: h => h('div')
}));
jest.mock('theme/components/molecules/m-form-errors.vue', () => ({
  render: h => h('div')
}));
jest.mock('theme/components/organisms/o-product-card.vue', () => ({}));
jest.mock('src/modules/orders-history', () => ({
  canOrderItemHaveUpgrades: () => true
}));
jest.mock('src/modules/customization-system', () => ({
  ...jest.requireActual('src/modules/customization-system/composables/use-customization-state'),
  ...jest.requireActual('src/modules/customization-system/types/production-time-selector-standard-option-value-id'),
  ...jest.requireActual('src/modules/customization-system/types/option-type'),
  requiredCustomizationsFilter: () => true,
  useAvailableCustomizations: productCustomizations => ({
    availableCustomizations: productCustomizations,
    availableOptionValues: ref([]),
    customizationAvailableOptionValues: computed(() => Object.fromEntries(
      productCustomizations.value.map(customization => [customization.id, customization.optionData.values])
    ))
  }),
  useExistingCartItemOptionValues: () => ({ addedToCartOptionValueId: ref({}) }),
  useOptionValueActions: () => ({ executeActionsByCustomizationIdAndCustomizationOptionValue: jest.fn() }),
  useEntityBusyState: () => ({ isSomeEntityBusy: ref(false), onEntityBusyChanged: jest.fn() }),
  useCustomizationsOptionsDefaultValue: jest.fn(),
  useAvailableOptionsValuesFilter: () => ({
    filteredOptionValues: ref({ upgrades: [] }),
    filteredOptionValuesIdsByCustomizationId: ref({ upgrades: [] })
  }),
  useCustomizationsFilter: availableCustomizations => ({
    filteredCustomizations: computed(() => availableCustomizations.value.filter(customization => customization.id === 'upgrades'))
  }),
  useCustomizationsBundleOptions: () => ({ bundleOptions: computed(() => ({})) })
}));

const mockUpgradeCustomization = {
  id: 'upgrades',
  optionData: { values: [{ id: 'upgrade' }, { id: 'second' }] }
};
const mockProductionTimeCustomization = {
  id: 'production-time',
  optionData: {
    type: OptionType.PRODUCTION_TIME,
    values: [{ id: PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID }]
  }
};
const wrappers: Wrapper<Vue>[] = [];

function existingItem (selectedUpgradeIds: string[], plushieId = 'one'): CartItem {
  return {
    sku: 'alteration',
    extension_attributes: {
      plushie_id: plushieId,
      customization_state: [{ customization_id: 'upgrades', value: selectedUpgradeIds }]
    }
  } as unknown as CartItem;
}

async function flush (): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }

  await Vue.nextTick();
}

async function mountForm (hasProductionTime = true, plushieId = 'one'): Promise<Wrapper<Vue>> {
  const customizations = hasProductionTime
    ? [mockProductionTimeCustomization, mockUpgradeCustomization]
    : [mockUpgradeCustomization];
  const wrapper = mount(AlterationProductForm, {
    propsData: {
      orderItem: { quantity: 1, extension_attributes: { plushie_id: plushieId, alteration_product: { sku: 'alteration' } } },
      alterationProduct: { id: 1, customizations },
      isExpandable: false
    },
    mocks: { $t: value => value }
  });
  wrappers.push(wrapper);
  await flush();
  return wrapper;
}

async function selectUpgrades (wrapper: Wrapper<Vue>, value: string[]): Promise<void> {
  wrapper.findComponent({ name: 'CustomizationOption' }).vm.$emit('input', { customizationId: 'upgrades', value });
  await flush();
}

async function submitForm (wrapper: Wrapper<Vue>): Promise<void> {
  await wrapper.find('form').trigger('submit');
  await flush();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockExistingCartItem.value = existingItem(['upgrade']);
  mockSecondExistingCartItem.value = undefined;
  mockIsCartLocked.value = false;
  mockDispatch.mockImplementation(action => {
    if (action === 'cart/removeItem') {
      mockExistingCartItem.value = undefined;
    }

    return Promise.resolve();
  });
});

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.destroy());
});

describe('alteration product form', () => {
  it('edits only the upgrade in the cart, not another product for the same plushie', async () => {
    await mountForm();

    expect(mockCartItemSku?.value).toBe('alteration');
  });

  it('removes the existing item after its only upgrade is unchecked', async () => {
    const item = mockExistingCartItem.value;
    const wrapper = await mountForm();
    await selectUpgrades(wrapper, []);
    expect((wrapper.vm as Vue & { customizationOptionValue: Record<string, unknown> }).customizationOptionValue['production-time'])
      .toBe(PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID);
    expect(wrapper.find('button').text()).toBe('Update Cart');
    expect(wrapper.find('button').attributes('disabled')).toBeUndefined();
    await submitForm(wrapper);
    expect(mockDispatch).toHaveBeenCalledWith('cart/removeItem', { product: item });
    expect(mockValidate).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', {
      type: 'info',
      message: 'Upgrades were removed from the cart',
      timeToLive: 10000,
      action1: { label: 'OK' }
    });
    expect(wrapper.emitted('added-to-cart')).toBeUndefined();
    expect(mockPush).not.toHaveBeenCalled();
    expect(wrapper.find('button').text()).toBe('Add to Cart');
    expect(wrapper.find('button').attributes('disabled')).toBe('disabled');
  });

  it('removes the existing item after both upgrades are unchecked', async () => {
    mockExistingCartItem.value = existingItem(['upgrade', 'second']);
    const item = mockExistingCartItem.value;
    const wrapper = await mountForm();
    await selectUpgrades(wrapper, ['second']);
    await selectUpgrades(wrapper, []);
    await submitForm(wrapper);
    expect(mockDispatch).toHaveBeenCalledWith('cart/removeItem', { product: item });
  });

  it('saves the remaining upgrade when one of two is unchecked', async () => {
    mockExistingCartItem.value = existingItem(['upgrade', 'second']);
    const wrapper = await mountForm();
    await selectUpgrades(wrapper, ['second']);
    await submitForm(wrapper);
    expect(mockAddToCartHandler).toHaveBeenCalledTimes(1);
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/removeItem', expect.anything());
  });

  it('removes an empty selection without a production time customization', async () => {
    const item = mockExistingCartItem.value;
    const wrapper = await mountForm(false);
    await selectUpgrades(wrapper, []);
    expect(wrapper.find('button').text()).toBe('Update Cart');
    expect(wrapper.find('button').attributes('disabled')).toBeUndefined();
    await submitForm(wrapper);
    expect(mockDispatch).toHaveBeenCalledWith('cart/removeItem', { product: item });
  });

  it('does nothing when an empty add is submitted', async () => {
    mockExistingCartItem.value = undefined;
    const wrapper = await mountForm();
    expect(wrapper.find('button').text()).toBe('Add to Cart');
    expect(wrapper.find('button').attributes('disabled')).toBe('disabled');
    mockDispatch.mockClear();
    await submitForm(wrapper);
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockAddToCartHandler).not.toHaveBeenCalled();
  });

  it('allows an upgrade to be added again after removal', async () => {
    const wrapper = await mountForm();
    await selectUpgrades(wrapper, []);
    await submitForm(wrapper);
    await selectUpgrades(wrapper, ['upgrade']);
    expect(wrapper.find('button').text()).toBe('Add to Cart');
    expect(wrapper.find('button').attributes('disabled')).toBeUndefined();
    await submitForm(wrapper);
    expect(mockAddToCartHandler).toHaveBeenCalledTimes(1);
  });

  it('shows a danger notice and unlocks the controls after a server failure', async () => {
    mockDispatch.mockImplementation(action => {
      if (action === 'cart/removeItem') {
        mockExistingCartItem.value = undefined;

        return Promise.reject(new Error('Your cart is no longer available. Please add your items again.'));
      }

      return Promise.resolve();
    });
    const wrapper = await mountForm();
    await selectUpgrades(wrapper, []);
    await submitForm(wrapper);
    expect(mockDispatch.mock.calls.filter(([action]) => action === 'notification/spawnNotification')).toHaveLength(1);
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', {
      type: 'danger',
      message: 'Your cart is no longer available. Please add your items again.',
      action1: { label: 'OK' }
    });
    expect(wrapper.emitted('added-to-cart')).toBeUndefined();
    expect(mockPush).not.toHaveBeenCalled();
    expect(wrapper.findComponent({ name: 'CustomizationOption' }).props('isDisabled')).toBe(false);
    expect(wrapper.find('button').text()).toBe('Add to Cart');
  });

  it('blocks a removal in another form until the running cart change ends', async () => {
    mockSecondExistingCartItem.value = existingItem(['upgrade'], 'two');
    const secondItem = mockSecondExistingCartItem.value;
    let finishRemoval: () => void = () => undefined;
    mockDispatch.mockImplementation(action => {
      if (action !== 'cart/removeItem') {
        return Promise.resolve();
      }

      mockIsCartLocked.value = true;
      return new Promise(resolve => {
        finishRemoval = () => {
          mockIsCartLocked.value = false;
          resolve(undefined);
        };
      });
    });
    const removals = () => mockDispatch.mock.calls.filter(([action]) => action === 'cart/removeItem');
    const firstForm = await mountForm();
    const secondForm = await mountForm(true, 'two');
    await selectUpgrades(firstForm, []);
    await selectUpgrades(secondForm, []);
    await submitForm(firstForm);
    expect(secondForm.find('button').attributes('disabled')).toBe('disabled');
    await submitForm(secondForm);
    expect(removals()).toHaveLength(1);

    finishRemoval();
    await flush();
    expect(secondForm.find('button').attributes('disabled')).toBeUndefined();
    await submitForm(secondForm);
    expect(removals()).toHaveLength(2);
    expect(mockDispatch).toHaveBeenCalledWith('cart/removeItem', { product: secondItem });
    finishRemoval();
    await flush();
  });

  it('does not save when a cart change starts during validation', async () => {
    let finishValidation: (isValid: boolean) => void = () => undefined;
    mockValidate.mockImplementationOnce(() => new Promise(resolve => { finishValidation = resolve; }));
    const wrapper = await mountForm();
    await submitForm(wrapper);
    mockIsCartLocked.value = true;
    finishValidation(true);
    await flush();
    expect(mockAddToCartHandler).not.toHaveBeenCalled();
    expect(wrapper.emitted('added-to-cart')).toBeUndefined();
  });

  it('validates and preserves the success flow for a selected upgrade', async () => {
    const wrapper = await mountForm();
    await submitForm(wrapper);
    expect(mockValidate).toHaveBeenCalled();
    expect(mockAddToCartHandler).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('added-to-cart')).toHaveLength(1);
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', expect.objectContaining({
      message: 'Upgrades were added to the cart',
      action2: expect.objectContaining({ label: 'Proceed to checkout' })
    }));
  });
});
