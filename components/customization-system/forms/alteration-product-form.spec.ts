import Vue, { computed, ref } from 'vue';
import { mount } from '@vue/test-utils';
import AlterationProductForm from './alteration-product-form.vue';

const mockItem = ref<any>();
const mockSelected = ref<string[]>([]);
const mockDispatch = jest.fn();
const mockAdd = jest.fn().mockResolvedValue(undefined);
const mockValidate = jest.fn().mockResolvedValue(true);
const mockPush = jest.fn();
const mockOption = { id: 'upgrades', optionData: { values: [] } };

jest.mock('@vue-storefront/core/application-services', () => ({ useStore: () => ({ dispatch: mockDispatch, getters: {} }), useRouter: () => ({ push: mockPush }), useI18n: () => ({ t: value => value }) }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: value => value } }));
jest.mock('@storefront-ui/vue', () => ({ SfButton: { props: ['disabled'], render (h) { return h('button', { attrs: { disabled: this.disabled, type: 'submit' } }, this.$slots.default); } }, SfChevron: {}, SfHeading: {} }));
jest.mock('vee-validate', () => ({ ValidationObserver: { render (h) { return h('form', { on: this.$listeners }, this.$scopedSlots.default({ errors: {} })); } } }));
jest.mock('theme/helpers/use-add-to-cart', () => ({ useAddToCart: () => ({ addToCartHandler: mockAdd, isSubmitting: ref(false) }) }));
jest.mock('theme/helpers/use-existing-cart-item', () => ({ useExistingCartItem: () => ({ existingCartItem: mockItem }) }));
jest.mock('theme/helpers/use-alteration-product-customizations', () => ({ useAlterationProductCustomizations: () => ({ customizationsFilter: () => true, orderItemSelectedOptionValueIds: ref([]), orderItemOptionValue: ref({}), optionValuesFilter: () => true }) }));
jest.mock('theme/helpers/use-order-item-and-alteration-product-mapping', () => ({ useOrderItemAndAlterationProductMapping: () => ({}) }));
jest.mock('theme/helpers/use-collapsed-customizations-view', () => ({ useCollapsedCustomizationsView: () => ({ collapsedViewItemsByCustomization: ref({ upgrades: { isCustomizationFullyHidden: false, hiddenOptionValues: {} } }), hasMore: ref(false) }) }));
jest.mock('theme/helpers/use-form-validation', () => ({ getNestedFormRefs: () => ({}), useFormValidation: () => ({ validateAndGoToFirstError: mockValidate, goToFieldByName: jest.fn() }) }));
jest.mock('theme/helpers/use-rendered-order-template-refs', () => ({ useRenderedOrderTemplateRefs: () => ({ templateRef: ref(null), getRefsInRenderedOrder: () => [] }) }));
jest.mock('theme/components/customization-system/customization-option.vue', () => ({ name: 'CustomizationOption', render: h => h('div') }));
jest.mock('theme/components/molecules/m-form-errors.vue', () => ({ render: h => h('div') }));
jest.mock('theme/components/organisms/o-product-card.vue', () => ({}));
jest.mock('src/modules/orders-history', () => ({ canOrderItemHaveUpgrades: () => true }));
jest.mock('src/modules/customization-system', () => ({
  PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID: 'standard', OptionType: { PRODUCTION_TIME: 'production' }, requiredCustomizationsFilter: () => true,
  useCustomizationState: () => ({ customizationOptionValue: ref({}), customizationState: ref([]), existingCartItemCustomizationOptionValue: ref({}), selectedOptionValuesIds: mockSelected, updateCustomizationOptionValue: ({ value }) => { mockSelected.value = value; }, addCustomizationOptionValue: jest.fn(), removeCustomizationOptionValue: jest.fn() }),
  useAvailableCustomizations: () => ({ availableCustomizations: ref([mockOption]), availableOptionValues: ref([]), customizationAvailableOptionValues: ref({ upgrades: [] }) }),
  useExistingCartItemOptionValues: () => ({ addedToCartOptionValueId: ref({}) }),
  useOptionValueActions: () => ({ executeActionsByCustomizationIdAndCustomizationOptionValue: jest.fn() }),
  useEntityBusyState: () => ({ isSomeEntityBusy: ref(false), onEntityBusyChanged: jest.fn() }),
  useCustomizationsOptionsDefaultValue: jest.fn(),
  useAvailableOptionsValuesFilter: () => ({ filteredOptionValues: ref({ upgrades: [] }), filteredOptionValuesIdsByCustomizationId: ref({ upgrades: [] }) }),
  useCustomizationsFilter: () => ({ filteredCustomizations: ref([mockOption]) }),
  useCustomizationsBundleOptions: () => ({ bundleOptions: computed(() => ({})) })
}));

const item = { sku: 'alteration', extension_attributes: { plushie_id: 'one' } };
const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); await Vue.nextTick(); };
function render () {
  return mount(AlterationProductForm, { propsData: { orderItem: { quantity: 1, extension_attributes: { plushie_id: 'one' } }, alterationProduct: { id: 1, customizations: [mockOption] }, isExpandable: false }, mocks: { $t: value => value } });
}
beforeEach(() => { jest.clearAllMocks(); mockItem.value = item; mockSelected.value = ['standard']; mockDispatch.mockImplementation(action => { if (action === 'cart/removeItem') { mockItem.value = undefined; return Promise.resolve({ serverResponses: [{ status: 200 }] }); } return Promise.resolve(); }); });

it('removes an empty existing selection and returns to a disabled empty add', async () => {
  const wrapper = render();
  expect(wrapper.find('button').text()).toBe('Update Cart');
  expect(wrapper.find('button').attributes('disabled')).toBeUndefined();
  await wrapper.find('form').trigger('submit'); await flush();
  expect(mockValidate).not.toHaveBeenCalled();
  expect(mockDispatch).toHaveBeenCalledWith('cart/removeItem', { product: item, removeByParentSku: false });
  expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', { type: 'info', message: 'Upgrades were removed from the cart', timeToLive: 10000, action1: { label: 'OK' } });
  expect(wrapper.emitted('added-to-cart')).toBeUndefined();
  expect(mockPush).not.toHaveBeenCalled();
  expect(wrapper.find('button').text()).toBe('Add to Cart');
  expect(wrapper.find('button').attributes('disabled')).toBe('disabled');
  await wrapper.find('form').trigger('submit'); await flush();
  expect(mockDispatch).toHaveBeenCalledTimes(2);
  mockSelected.value = ['upgrade']; await Vue.nextTick();
  expect(wrapper.find('button').attributes('disabled')).toBeUndefined();
  await wrapper.find('form').trigger('submit'); await flush();
  expect(mockAdd).toHaveBeenCalledTimes(1);
  wrapper.destroy();
});

it('shows a danger notice on a resolved server failure', async () => {
  mockDispatch.mockImplementation(action => action === 'cart/removeItem' ? Promise.resolve({ serverResponses: [{ status: 404 }] }) : Promise.resolve());
  const wrapper = render();
  await wrapper.find('form').trigger('submit'); await flush();
  expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', expect.objectContaining({ type: 'danger' }));
  expect(mockDispatch.mock.calls.filter(([action]) => action === 'notification/spawnNotification')).toHaveLength(1);
  expect(wrapper.emitted('added-to-cart')).toBeUndefined();
  expect(mockPush).not.toHaveBeenCalled();
  wrapper.destroy();
});

it('validates and emits the existing success flow for a selected upgrade', async () => {
  mockSelected.value = ['upgrade'];
  const wrapper = render();
  await wrapper.find('form').trigger('submit'); await flush();
  expect(mockValidate).toHaveBeenCalled();
  expect(mockAdd).toHaveBeenCalled();
  expect(wrapper.emitted('added-to-cart')).toHaveLength(1);
  expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', expect.objectContaining({ message: 'Upgrades were added to the cart', action2: expect.objectContaining({ label: 'Proceed to checkout' }) }));
  wrapper.destroy();
});

it('removes an existing item when no production time or upgrade is selected', async () => {
  mockSelected.value = ['upgrade'];
  const wrapper = render();
  wrapper.findComponent({ name: 'CustomizationOption' }).vm.$emit('input', { customizationId: 'upgrades', value: [] });
  await Vue.nextTick();
  await wrapper.find('form').trigger('submit'); await flush();
  expect(mockDispatch).toHaveBeenCalledWith('cart/removeItem', { product: item, removeByParentSku: false });
  expect(mockAdd).not.toHaveBeenCalled();
  wrapper.destroy();
});

it('keeps a partial selection on the update path', async () => {
  mockSelected.value = ['upgrade', 'second'];
  const wrapper = render();
  wrapper.findComponent({ name: 'CustomizationOption' }).vm.$emit('input', { customizationId: 'upgrades', value: ['second'] });
  await Vue.nextTick();
  await wrapper.find('form').trigger('submit'); await flush();
  expect(mockAdd).toHaveBeenCalledTimes(1);
  expect(mockDispatch).not.toHaveBeenCalledWith('cart/removeItem', expect.anything());
  wrapper.destroy();
});
