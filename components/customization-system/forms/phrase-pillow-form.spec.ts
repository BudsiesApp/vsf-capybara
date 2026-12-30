import { shallowMount } from '@vue/test-utils';
import Vue, { ref } from 'vue';

import PhrasePillowForm from './phrase-pillow-form.vue';

const mockAddToCart = jest.fn();
const mockDispatch = jest.fn();
const mockExport = jest.fn();

jest.mock('config', () => ({ images: { baseUrl: '' } }));
jest.mock('@vue-storefront/core/application-services', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useStore: () => ({ dispatch: mockDispatch })
}));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: value => value } }));
jest.mock('@storefront-ui/vue', () => ({ SfButton: {}, SfHeading: {}, SfSteps: {} }));
jest.mock('vee-validate', () => ({ ValidationObserver: {} }));
jest.mock('src/modules/a-b-testing', () => ({ useABTestingCustomizationsFilter: () => ({}) }));
jest.mock('src/modules/vsf-storyblok-module', () => ({ useStoryblokReadinessTracker: () => ({ onStoryRendered: jest.fn() }) }));
jest.mock('src/modules/customization-system', () => ({
  useCustomizationState: () => ({ customizationOptionValue: {}, updateCustomizationOptionValue: jest.fn() }),
  useAvailableCustomizations: () => ({ availableCustomizations: [], availableOptionValues: [], customizationAvailableOptionValues: {} }),
  useOptionValueActions: () => ({}),
  useEntityBusyState: () => ({ isSomeEntityBusy: { value: false }, onEntityBusyChanged: jest.fn() }),
  useCustomizationsGroups: () => ({ customizationRootGroupCustomizations: {} }),
  useCustomizationsBundleOptions: () => ({}),
  useCustomizationsOptionsDefaultValue: jest.fn(),
  useCustomizationStatePreservation: () => ({ removePreservedState: jest.fn(), restorationSettled: true }),
  useSelectedOptionValueUrlQuery: () => ({}),
  useCustomizationsFilter: () => ({ filteredCustomizations: [] }),
  useEmailCustomization: () => ({ persistCustomerEmail: jest.fn() })
}));
jest.mock('theme/helpers/use-add-to-cart', () => ({ useAddToCart: () => ({ addToCartHandler: mockAddToCart, isSubmitting: { value: false } }) }));
jest.mock('theme/helpers/use-bulk-images-upload', () => ({ useBulkImagesUpload: () => ({}) }));
jest.mock('theme/helpers/use-component-unmounted-checker', () => ({ useComponentUnmountedChecker: () => ({ isUnmounted: { value: false } }) }));
jest.mock('theme/helpers/use-phrase-pillow-form-steps', () => ({
  usePhrasePillowFormSteps: () => ({ currentStep: require('vue').ref(0), stepsCustomizations: [], stepsList: [], lastStepName: '', lastStepAvailableCustomizations: [] })
}));
jest.mock('theme/helpers/use-product-quantity', () => ({ useProductQuantity: () => ({ quantity: 1 }) }));
jest.mock('theme/components/customization-system/customization-option.vue', () => ({}));
jest.mock('theme/components/molecules/m-block-story.vue', () => ({}));
jest.mock('theme/components/customization-system/forms/phrase-pillow-form-last-step.vue', () => ({}));
jest.mock('theme/components/customization-system/forms/phrase-pillow-form-preview.vue', () => ({}));

it('allows submitting only with loaded templates and reports a design that cannot be exported', async () => {
  const isTemplateLoading = ref(true);
  mockExport.mockRejectedValue(new Error('design failed'));
  const wrapper = shallowMount(PhrasePillowForm as any, {
    propsData: { product: { id: 1, sku: 'pillow' } },
    mocks: { $t: value => value },
    stubs: {
      ValidationObserver: {
        methods: { validate: async () => true },
        render (h) { return h('div', this.$slots.default); }
      },
      SfStep: true,
      PhrasePillowFormPreview: {
        setup: () => ({ isTemplateLoading, getProcessedImageUploadCustomizationStateItem: mockExport }),
        render: h => h('div')
      }
    }
  });
  const form = wrapper.vm as any;
  await Vue.nextTick();
  expect(form.isSubmitButtonDisabled).toBe(true);
  await form.onFormSubmit();
  expect(mockExport).not.toHaveBeenCalled();

  isTemplateLoading.value = false;
  expect(form.isSubmitButtonDisabled).toBe(false);
  await form.onFormSubmit();
  expect(mockAddToCart).not.toHaveBeenCalled();
  expect(mockDispatch).toHaveBeenCalledWith(
    'notification/spawnNotification',
    expect.objectContaining({ type: 'danger', message: expect.stringContaining('design failed') })
  );
  expect(form.isSubmitButtonDisabled).toBe(false);
  wrapper.destroy();
});
