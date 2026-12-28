import { shallowMount } from '@vue/test-utils';

import MArtworkUpload from 'theme/components/molecules/m-artwork-upload.vue';

import MBaseForm from './m-base-form.vue';
import OBulkQuoteOrderForm from './o-bulk-quote-order-form.vue';
import OKeychainQuoteOrderForm from './o-keychain-quote-order-form.vue';
import OPillowQuoteOrderForm from './o-pillow-quote-order-form.vue';

// The forms' modules would pull in the whole application, and Jest cannot parse two of the packages.
jest.mock('config', () => ({ budsies: {} }));
jest.mock('@vue-storefront/i18n', () => ({ t: (key: string) => key }));
jest.mock('@vue-storefront/i18n/resource/countries.json', () => []);
jest.mock('@storefront-ui/vue/src/utilities/mobile-observer', () => ({ mapMobileObserver: () => ({ isMobile: () => false }), unMapMobileObserver: jest.fn() }));
jest.mock('src/modules/budsies', () => ({ BulkorderQuoteProductId: {}, BulkOrderStatus: {}, ProductId: {}, ProductValue: {} }));
jest.mock('src/modules/customization-system', () => ({
  useAvailableCustomizations: () => ({ availableCustomizations: { value: [] }, customizationAvailableOptionValues: { value: {} } }),
  useCustomizationState: () => ({ customizationOptionValue: {}, customizationState: [], selectedOptionValuesIds: [] })
}));
jest.mock('src/modules/file-storage', () => ({}));
jest.mock('src/modules/shared', () => ({ createPhoneHelpers: () => ({ formatPhoneNumberForDisplay: () => '' }) }));
jest.mock('theme/helpers/use-bulk-request-lead-source', () => ({ useBulkRequestLeadSource: () => ({ leadSourceCustomization: {} }) }));
jest.mock('theme/helpers/use-form-validation', () => ({ useFormValidation: () => ({ getFieldAnchorName: (name: string) => name, goToFieldByName: jest.fn() }) }));
jest.mock('theme/components/customization-system/customization-option.vue', () => ({}));
jest.mock('theme/components/molecules/m-bodypart-option-configurator.vue', () => ({}));
jest.mock('theme/components/molecules/m-checkbox.vue', () => ({}));
jest.mock('theme/components/molecules/m-form-errors.vue', () => ({ render: (h) => h('div') }));
jest.mock('theme/components/molecules/m-multiselect.vue', () => ({}));
jest.mock('vee-validate', () => ({
  extend: jest.fn(),
  ValidationObserver: { render (h) { return h('div', this.$scopedSlots.default?.({ errors: {} })); } },
  ValidationProvider: { render (h) { return h('div', this.$scopedSlots.default?.({ errors: [] })); } }
}));
jest.mock('vee-validate/dist/rules', () => ({}));
jest.mock('@storefront-ui/vue', () => ({
  SfButton: { render (h) { return h('button', { attrs: this.$attrs, on: this.$listeners }, this.$slots.default); } },
  SfHeading: {},
  SfInput: {},
  SfRadio: {},
  SfSelect: {}
}));
jest.mock('theme/components/molecules/m-artwork-upload.vue', () => ({ name: 'MArtworkUpload', render: (h) => h('div') }));
jest.mock('theme/helpers/use-bulkorder-base-form-persistance-state', () => ({
  useBulkorderBaseFormPersistanceState: jest.fn()
}));
jest.mock('src/modules/persisted-customer-data', () => ({
  usePersistedEmail: () => ({}),
  usePersistedFirstName: () => ({}),
  usePersistedLastName: () => ({}),
  usePersistedPhoneNumber: () => ({}),
  usePersistedShippingCountry: () => ({})
}));
jest.mock('@vue-storefront/core/additional-content', () => ({
  AdditionalContentOutlet: {},
  useAdditionalContent: () => []
}));

// shallowMount would replace these mocks with empty stubs, and their content with them.
const { ValidationObserver, ValidationProvider } = jest.requireMock('vee-validate');
const { SfButton } = jest.requireMock('@storefront-ui/vue');
const product = { id: 1, sku: 'CustomBulkSample_bundle', customizations: [] };

function mountForm (component: any) {
  return shallowMount(component, {
    propsData: { product, artworkUploadUrl: 'https://uploads.example.test', formTitle: 'Quote' },
    mocks: { $t: (key: string) => key, $store: { getters: {} } },
    stubs: { MBaseForm: true, SfButton, ValidationObserver }
  });
}

function mountBaseForm () {
  return shallowMount(MBaseForm, {
    propsData: {
      product,
      artworkUploadUrl: 'https://uploads.example.test',
      value: { customerImages: [], country: '' },
      getFieldAnchorName: (name: string) => name
    },
    computed: { backendProductId: () => 'backend-product', customerTypeOptions: () => [] },
    mocks: { $t: (key: string) => key },
    provide: { ImageHandlerService: {} },
    stubs: { SfButton, ValidationProvider }
  });
}

describe('bulk quote forms', () => {
  it('toggles the additional quantity with a button that does not submit the form', async () => {
    const wrapper = mountBaseForm();
    const button = wrapper.find('button');
    const additionalQuantity = wrapper.find('._additional-quantity');

    expect(button.attributes('type')).toBe('button');
    expect(additionalQuantity.isVisible()).toBe(false);

    await button.trigger('click');

    expect(additionalQuantity.isVisible()).toBe(true);
  });

  it('reports the busy state of the artwork uploader', () => {
    const wrapper = mountBaseForm();

    wrapper.findComponent(MArtworkUpload as any).vm.$emit('is-busy-changed', true);

    expect(wrapper.emitted('artwork-busy-changed')).toEqual([[true]]);
  });

  it.each([
    ['plushie', OBulkQuoteOrderForm],
    ['keychain', OKeychainQuoteOrderForm],
    ['pillow', OPillowQuoteOrderForm]
  ])('blocks only the submission of the %s form while a photo is uploading', async (_, component) => {
    const wrapper = mountForm(component);
    const validate = jest.fn().mockResolvedValue(false);
    (wrapper.vm as any).validateAndGoToFirstError = validate;
    const baseForm = wrapper.findComponent(MBaseForm as any);
    const button = wrapper.find('button');

    baseForm.vm.$emit('artwork-busy-changed', true);
    await wrapper.vm.$nextTick();
    await (wrapper.vm as any).onSubmit();

    expect(button.attributes('disabled')).toBeDefined();
    expect(baseForm.props('isDisabled')).toBe(false);
    expect(validate).not.toHaveBeenCalled();

    baseForm.vm.$emit('artwork-busy-changed', false);
    await wrapper.vm.$nextTick();
    await (wrapper.vm as any).onSubmit();

    expect(button.attributes('disabled')).toBeUndefined();
    expect(validate).toHaveBeenCalledTimes(1);
  });
});
