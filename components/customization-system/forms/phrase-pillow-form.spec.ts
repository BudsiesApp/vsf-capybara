import { mount, Wrapper } from '@vue/test-utils';
import Vue, { ref } from 'vue';

import MLivePreview from 'theme/components/molecules/m-live-preview.vue';

import PhrasePillowForm from './phrase-pillow-form.vue';
import PhrasePillowFormPreview from './phrase-pillow-form-preview.vue';

type Outcome = 'succeed' | 'fail';
interface Request { sku: string, succeed: () => void, fail: () => void }

const mockState = ref<Record<string, any>>({});
const mockEditor = Vue.observable({ isFitting: false, points: ['0'] });
const mockCrop = jest.fn(async () => 'data:crop');
const mockAddToCart = jest.fn();
const mockDispatch = jest.fn();
const mockValidate = jest.fn();
const mockSku = (sku: string) => ({ id: sku, sku });
const mockCustomizations = [
  { id: 'front', optionData: { sku: 'front_design' } },
  { id: 'back', optionData: { sku: 'back_design' } },
  { id: 'accent', optionData: { sku: 'accent_color' } },
  { id: 'name', optionData: { sku: 'pet-name' } },
  { id: 'photo', optionData: { displayWidget: 'image_upload' } }
];

jest.mock('config', () => ({ images: { baseUrl: '', fileuploaderUploadUrl: '' } }));
jest.mock('@vue-storefront/core/application-services', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useStore: () => ({ dispatch: mockDispatch })
}));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, getThumbnailPath: path => path }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: value => value } }));
jest.mock('@storefront-ui/vue', () => ({ SfButton: { render: h => h('button') }, SfHeading: { render: h => h('h3') }, SfSteps: {} }));
jest.mock('vee-validate', () => ({ ValidationObserver: {} }));
jest.mock('src/modules/a-b-testing', () => ({ useABTestingCustomizationsFilter: () => ({}) }));
jest.mock('src/modules/file-storage', () => ({ ImageType: {} }));
jest.mock('src/modules/vsf-storyblok-module', () => ({ useStoryblokReadinessTracker: () => ({ onStoryRendered: jest.fn() }) }));
jest.mock('src/modules/customization-system', () => ({
  isFileUploadValue: value => Array.isArray(value) || !!value?.url,
  WidgetType: { IMAGE_UPLOAD: 'image_upload' },
  useCustomizationState: () => ({
    customizationOptionValue: mockState,
    updateCustomizationOptionValue: ({ customizationId, value }) => {
      mockState.value = { ...mockState.value, [customizationId]: value };
    }
  }),
  useAvailableCustomizations: () => ({
    availableCustomizations: mockCustomizations,
    availableOptionValues: ['paw', 'star', 'dogs', 'plain'].map(mockSku),
    customizationAvailableOptionValues: {}
  }),
  useOptionValueActions: () => ({}),
  useEntityBusyState: () => ({ isSomeEntityBusy: { value: false }, onEntityBusyChanged: jest.fn() }),
  useCustomizationsGroups: () => ({ customizationRootGroupCustomizations: { group: [mockCustomizations[0]] } }),
  useCustomizationsBundleOptions: () => ({}),
  useCustomizationsOptionsDefaultValue: jest.fn(),
  useCustomizationStatePreservation: () => ({ removePreservedState: jest.fn(), restorationSettled: true }),
  useSelectedOptionValueUrlQuery: () => ({}),
  useCustomizationsFilter: () => ({ filteredCustomizations: [] }),
  useEmailCustomization: () => ({ persistCustomerEmail: jest.fn() })
}));
jest.mock('theme/helpers/use-add-to-cart', () => ({ useAddToCart: () => ({ addToCartHandler: mockAddToCart, isCartLocked: { value: false }, isSubmitting: { value: false } }) }));
jest.mock('theme/helpers/use-backend-product-id', () => ({ useBackendProductId: () => ({ backendProductId: { value: 'pillow' } }) }));
jest.mock('theme/helpers/use-bulk-images-upload', () => ({ useBulkImagesUpload: () => ({}) }));
jest.mock('theme/helpers/use-phrase-pillow-form-steps', () => ({
  usePhrasePillowFormSteps: () => ({
    currentStep: require('vue').ref(0),
    lastStepAvailableCustomizations: [],
    lastStepName: '',
    stepsCustomizations: [{ id: 'group', name: 'Front Design' }],
    stepsList: []
  })
}));
jest.mock('theme/helpers/use-product-quantity', () => ({ useProductQuantity: () => ({ quantity: 1 }) }));
jest.mock('theme/components/molecules/m-block-story.vue', () => ({ render: h => h('div') }));
jest.mock('theme/components/molecules/m-design-images.vue', () => ({ render: h => h('div') }));
jest.mock('theme/components/molecules/m-background-editor.vue', () => ({
  name: 'EditorStub',
  props: ['disabled'],
  computed: { isFitting: () => mockEditor.isFitting },
  methods: { setBackgroundImage: () => {}, getCroppedBackground: () => mockCrop(), getCropPoints: () => mockEditor.points },
  render (h) { return h('div', this.$slots.default); }
}));
jest.mock('theme/components/customization-system/customization-option.vue', () => ({
  name: 'OptionStub', props: ['isDisabled'], render: h => h('i')
}));
jest.mock('theme/components/customization-system/forms/phrase-pillow-form-last-step.vue', () => ({
  name: 'LastStepStub', props: ['isDisabled', 'isSubmitButtonDisabled'], render: h => h('i')
}));

const NAME_FIELD = '<text class="custom-text" data-name="pet-name" data-max-width="600" data-max-font-size="150"></text><path class="accent"/>';
const REMINDER = ['info', 'Please check your design in the preview, then click Add to Cart again.'];
const ARTWORK_FAILURE = ['danger', 'We could not prepare your pillow design. Please try again.'];
const photo = { id: 'photo', url: 'photo.jpg' };

describe('PhrasePillowForm', () => {
  const originalFetch = global.fetch;
  let requests: Request[];
  let uploads: { file: Blob, succeed: () => void, fail: () => void }[];
  let wrapper: Wrapper<Vue>;

  async function settle () {
    for (let i = 0; i < 25; i++) await Vue.nextTick();
  }

  const form = () => wrapper.vm as any;
  const preview = () => wrapper.findComponent(PhrasePillowFormPreview as any).vm as any;
  const messages = () => mockDispatch.mock.calls.map(([, { type, message }]) => [type, message]);
  const small = () => wrapper.find('._preview-image-small');
  const large = (side: 'front' | 'back') => wrapper.find(side === 'front' ? '._front-preview' : '._back-preview');
  const shown = (view: { element: Element }) => view.element.querySelector('g')?.id;
  const failure = (view: Wrapper<any>) => view.find('._retry-button').exists() && view.text().includes('Could not load this design.');
  const isLocked = () => ['EditorStub', 'OptionStub', 'LastStepStub'].map(name => {
    const { disabled, isDisabled } = wrapper.findComponent({ name }).props() as any;
    return !!(disabled || isDisabled);
  });

  async function select (state: Record<string, any>) {
    mockState.value = { ...mockState.value, ...state };
    await settle();
  }

  // Answers the only request for a template
  async function respond (sku: string, outcome: Outcome = 'succeed') {
    const matching = requests.filter(request => request.sku === sku);
    expect(matching).toHaveLength(1);
    requests = requests.filter(request => request !== matching[0]);
    matching[0][outcome]();
    await settle();
  }

  async function flip (isBackFocused: boolean) {
    preview().switchFocusedSide(isBackFocused);
    await settle();
  }

  async function submit () {
    const attempt = form().onFormSubmit();
    await settle();
    return attempt;
  }

  async function startUpload () {
    const attempt = form().onFormSubmit();
    await settle();
    expect(uploads).toHaveLength(2);
    return async (outcome: Outcome = 'succeed') => {
      uploads.splice(0).forEach(upload => upload[outcome]());
      await attempt;
    };
  }

  const read = (blob: Blob) => new Promise<string>(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(blob);
  });

  function expectEndedWith (message: string[]) {
    expect(messages()).toEqual([message]);
    expect(mockAddToCart).not.toHaveBeenCalled();
    expect(mockState.value.photo).toEqual(photo);
    expect(isLocked()).toEqual([false, false, false]);
  }

  // The preview leaves a failed load unhandled. Here that would end the test run.
  beforeAll(() => {
    const { methods } = (MLivePreview as any).options;
    const { loadSvgTemplate } = methods;
    jest.spyOn(methods, 'loadSvgTemplate').mockImplementation(function () {
      return loadSvgTemplate.call(this).catch(() => {});
    });

    // As in a browser, text has no size inside an element that is not displayed
    const isDisplayed = (element: HTMLElement | null): boolean => !element ||
      (element.style.display !== 'none' && isDisplayed(element.parentElement));
    (global as any).SVGTextElement = SVGElement;
    (SVGElement.prototype as any).getBBox = function () {
      return { width: isDisplayed(this) ? parseFloat(this.style.fontSize) * this.textContent.length : 0 };
    };
  });
  afterAll(() => {
    delete (global as any).SVGTextElement;
    delete (SVGElement.prototype as any).getBBox;
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    mockValidate.mockResolvedValue(true);
    mockAddToCart.mockResolvedValue(undefined);
    mockEditor.isFitting = false;
    mockEditor.points = ['0'];
    mockState.value = { front: 'paw', back: 'dogs', name: 'Rex', photo };
    requests = [];
    uploads = [];
    global.fetch = jest.fn((url: string) => new Promise((resolve) => {
      const sku = url.split('/').slice(-2)[0];
      const svg = `<svg xmlns="http://www.w3.org/2000/svg"><g id="${sku}" class="background-image-container"></g>${NAME_FIELD}</svg>`;
      requests.push({
        sku,
        succeed: () => resolve({ ok: true, text: async () => svg } as any),
        fail: () => resolve({ ok: false } as any)
      });
    })) as any;
    const slots = { render (h) { return h('div', this.$slots.default); } };
    wrapper = mount(PhrasePillowForm as any, {
      propsData: { product: { id: 1, sku: 'pillow' } },
      mocks: { $t: value => value },
      provide: {
        WindowObject: window,
        ImageHandlerService: { getOriginalImageUrl: url => url },
        FileProcessingRepositoryFactory: {
          create: () => ({
            uploadFile: (file: Blob) => new Promise((resolve, reject) => {
              const id = `artwork-${uploads.length}`;
              uploads.push({ file, succeed: () => resolve({ id, url: id }), fail: () => reject(new Error('secret detail')) });
            })
          })
        }
      },
      stubs: {
        ValidationObserver: { methods: { validate: mockValidate }, ...slots },
        SfSteps: slots,
        SfStep: slots
      }
    });
    await settle();
    await respond('paw');
    await respond('dogs');
  });

  afterEach(() => {
    wrapper.destroy();
    global.fetch = originalFetch;
  });

  it('keeps the preview on the selected design when an earlier template arrives late', async () => {
    await select({ back: 'plain' });
    expect(form().isSubmitButtonDisabled).toBe(true);
    expect(preview().$refs.backPreview.getCustomizedSVG(1)).toBeUndefined();

    await select({ back: 'dogs' });
    await respond('dogs');
    await respond('plain');
    expect([shown(large('back')), shown(small())]).toEqual(['dogs', 'dogs']);
    expect(form().isSubmitButtonDisabled).toBe(false);
  });

  it('locks edits and adds the shown pillow once', async () => {
    const finishUpload = await startUpload();
    expect(isLocked()).toEqual([true, true, true]);
    const [front, back] = await Promise.all(uploads.map(({ file }) => read(file)));
    expect(front).toContain('id="paw"');
    expect(front).toContain('data:crop');
    expect(back).toContain('id="dogs"');
    await submit();

    let added;
    mockAddToCart.mockImplementation(async () => { added = { ...mockState.value }; });
    await finishUpload();
    expect(mockAddToCart).toHaveBeenCalledTimes(1);
    expect(mockCrop).toHaveBeenCalledTimes(1);
    expect(added).toEqual({
      front: 'paw', back: 'dogs', name: 'Rex', photo: [{ id: 'artwork-0', url: 'artwork-0' }, { id: 'artwork-1', url: 'artwork-1' }, photo]
    });
    expect(messages()).toEqual([]);
    expect(isLocked()).toEqual([false, false, false]);
  });

  it('waits for the photo fit before a submission', async () => {
    mockEditor.isFitting = true;
    await settle();
    expect(form().isSubmitButtonDisabled).toBe(true);
    await submit();
    expect(mockValidate).not.toHaveBeenCalled();
  });

  it.each([
    ['design', async () => { await select({ back: 'plain' }); await respond('plain'); }],
    ['crop', async () => { mockEditor.points = ['1']; }],
    ['name', () => select({ name: undefined })],
    ['accent color', () => select({ accent: undefined })]
  ])('discards the artwork when navigation changes the %s during upload', async (_name, navigate) => {
    // The stubbed color of an option value is its SKU
    (preview().customizationOptionValues as any[]).forEach(value => Vue.set(value, 'color', value.sku));
    await select({ accent: 'star' });
    const finishUpload = await startUpload();
    await navigate();
    await finishUpload();
    expectEndedWith(REMINDER);
  });

  it.each([
    ['Flip', () => flip(true)],
    ['Back and Forward, while the design still loads', async () => { await select({ back: 'plain' }); await select({ back: 'dogs' }); }]
  ])('adds the pillow after %s during upload', async (_name, navigate) => {
    const finishUpload = await startUpload();
    await navigate();
    await finishUpload();
    expect(mockAddToCart).toHaveBeenCalledTimes(1);
    expect(messages()).toEqual([]);
  });

  it('reports a failed upload without its details', async () => {
    const finishUpload = await startUpload();
    await expect(finishUpload('fail')).rejects.toThrow('secret detail');
    expectEndedWith(ARTWORK_FAILURE);
  });

  it('shows the large preview in the small one without loading it again', async () => {
    (preview().customizationOptionValues as any[]).forEach(value => Vue.set(value, 'color', 'red'));
    await select({ accent: 'star' });
    await flip(true);
    expect(requests).toHaveLength(0);
    expect(shown(small())).toBe('paw');
    expect(small().find('text').text()).toBe('Rex');
    expect((small().find('.accent').element as SVGElement).style.fill).toBe('red');
    expect(small().find('img').attributes('src')).toBe('data:crop');
  });

  it('retries each failed side on its own and never submits', async () => {
    await select({ front: 'star', back: 'plain' });
    await respond('plain', 'fail');
    expect([failure(small()), failure(large('back')), failure(large('front'))]).toEqual([true, true, false]);
    expect(shown(small())).toBeUndefined();
    await respond('star', 'fail');
    expect(failure(large('front'))).toBe(true);
    expect(form().isSubmitButtonDisabled).toBe(true);
    await submit();
    expect(mockValidate).not.toHaveBeenCalled();

    await large('front').find('._retry-button').trigger('click');
    expect(requests.map(({ sku }) => sku)).toEqual(['star']);
    expect([failure(large('front')), failure(small())]).toEqual([false, true]);
    await respond('star', 'fail');
    expect(failure(large('front'))).toBe(true);

    await flip(true);
    expect(requests).toHaveLength(0);
    await small().find('._retry-button').trigger('click');
    await respond('star');
    expect([shown(small()), shown(large('front')), failure(large('back'))]).toEqual(['star', 'star', true]);
    expect(form().isSubmitButtonDisabled).toBe(true);

    await select({ back: 'dogs' });
    await respond('dogs');
    expect(form().isSubmitButtonDisabled).toBe(false);
    expect(messages()).toEqual([]);
    expect(uploads).toHaveLength(0);
    expect(mockAddToCart).not.toHaveBeenCalled();
  });

  it('exports the name at its large preview size when the front changes while the back is focused', async () => {
    await flip(true);
    await select({ front: 'star' });
    await respond('star');

    const finishUpload = await startUpload();
    expect(await read(uploads[0].file)).toContain('font-size: 150px');
    await finishUpload();
  });

  it('adds nothing when the shopper leaves during upload', async () => {
    const finishUpload = await startUpload();
    wrapper.destroy();
    await finishUpload();
    expect(mockAddToCart).not.toHaveBeenCalled();
  });

  it('shows a cart error and unlocks the form', async () => {
    mockAddToCart.mockRejectedValue(new Error('out of stock'));
    const finishUpload = await startUpload();
    await finishUpload();
    expect(messages()).toEqual([['danger', 'out of stock']]);
    expect(isLocked()).toEqual([false, false, false]);
  });
});
