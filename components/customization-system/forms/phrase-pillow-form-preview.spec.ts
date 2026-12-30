import { mount, Wrapper } from '@vue/test-utils';
import Vue from 'vue';

import PhrasePillowFormPreview from './phrase-pillow-form-preview.vue';

jest.mock('config', () => ({ images: { fileuploaderUploadUrl: '' } }));
jest.mock('@storefront-ui/vue', () => ({ SfHeading: { render: h => h('h3') } }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, getThumbnailPath: path => path }));
jest.mock('@vue-storefront/core/i18n', () => ({ __esModule: true, default: { t: value => value } }));
jest.mock('src/modules/customization-system', () => ({
  isFileUploadValue: value => !!value?.url,
  WidgetType: { IMAGE_UPLOAD: 'image_upload' }
}));
jest.mock('src/modules/file-storage', () => ({ ImageType: {} }));
jest.mock('theme/helpers/use-backend-product-id', () => ({ useBackendProductId: () => ({ backendProductId: { value: 'pillow' } }) }));
jest.mock('theme/components/molecules/m-design-images.vue', () => ({ render: h => h('div') }));
jest.mock('theme/components/molecules/m-background-editor.vue', () => ({
  methods: { setBackgroundImage: () => {}, getCroppedBackground: async () => 'data:image/png;base64,photo' },
  render (h) { return h('div', this.$slots.default); }
}));

const FAILURE = 'We could not load the pillow design. Please try again or choose another design.';
const template = (sku: string) => `<svg xmlns="http://www.w3.org/2000/svg"><g id="${sku}"></g></svg>`;
const createDesign = (id: string, sku: string) => ({ id, optionData: { sku } });

describe('PhrasePillowFormPreview', () => {
  const originalFetch = global.fetch;
  let requests: { sku: string, succeed: () => void, fail: () => void }[];
  let uploadFile: jest.Mock;
  let wrapper: Wrapper<Vue>;

  async function settle () {
    for (let i = 0; i < 15; i++) await Vue.nextTick();
  }

  async function respond (sku: string, action: 'succeed' | 'fail' = 'succeed') {
    const matching = requests.filter(request => request.sku === sku);
    requests = requests.filter(request => request.sku !== sku);
    expect(matching).not.toHaveLength(0);
    matching.forEach(request => request[action]());
    await settle();
  }

  async function select (front: string, back: string) {
    await wrapper.setProps({ customizationOptionValue: { front, back, photo: { id: 'photo', url: 'photo.jpg' } } });
    await settle();
  }

  const isLoading = () => (wrapper.vm as any).isTemplateLoading;
  const shownBack = () => (wrapper.vm.$refs.backPreview as Vue).$el.querySelector('g')?.id;

  async function exportedDesigns () {
    uploadFile.mockClear();
    await (wrapper.vm as any).getProcessedImageUploadCustomizationStateItem();
    return Promise.all(uploadFile.mock.calls.map(([blob]) => new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(/<g id="(\w+)"/.exec(reader.result as string)?.[1]);
      reader.readAsText(blob);
    })));
  }

  beforeEach(async () => {
    requests = [];
    uploadFile = jest.fn(async () => ({ id: 'artwork', url: 'artwork.svg' }));
    global.fetch = jest.fn((url: string) => new Promise((resolve) => {
      const sku = url.split('/').slice(-2)[0];
      requests.push({
        sku,
        succeed: () => resolve({ ok: true, text: async () => template(sku) } as any),
        fail: () => resolve({ ok: false } as any)
      });
    })) as any;
    wrapper = mount(PhrasePillowFormPreview as any, {
      propsData: {
        customizationOptionValue: {},
        customizationOptionValues: ['paw', 'star', 'dogs', 'plain'].map(sku => ({ id: sku, sku })),
        customizations: [
          createDesign('front', 'front_design'),
          createDesign('back', 'back_design'),
          { id: 'photo', optionData: { displayWidget: 'image_upload' } }
        ],
        productId: 1,
        svgPath: '/templates'
      },
      provide: {
        WindowObject: window,
        ImageHandlerService: { getOriginalImageUrl: url => url },
        FileProcessingRepositoryFactory: { create: () => ({ uploadFile }) }
      }
    });
    await select('paw', 'dogs');
    await respond('paw');
    await respond('dogs');
  });

  afterEach(() => {
    wrapper.destroy();
    global.fetch = originalFetch;
  });

  it('keeps the preview and artwork on the selected design when an earlier template arrives late', async () => {
    expect(await exportedDesigns()).toEqual(['paw', 'dogs']);

    await select('paw', 'plain');
    expect(isLoading()).toBe(true);
    await expect(exportedDesigns()).rejects.toThrow(FAILURE);
    expect(uploadFile).not.toHaveBeenCalled();

    await select('paw', 'dogs');
    await respond('dogs');
    expect(isLoading()).toBe(false);

    await respond('plain');
    expect(shownBack()).toBe('dogs');
    expect(await exportedDesigns()).toEqual(['paw', 'dogs']);
  });

  it('stays unavailable when only an earlier template has arrived', async () => {
    await select('paw', 'plain');
    await select('paw', 'star');
    await respond('plain');
    expect(isLoading()).toBe(true);
    await expect(exportedDesigns()).rejects.toThrow(FAILURE);

    await respond('star');
    expect(shownBack()).toBe('star');
    expect(await exportedDesigns()).toEqual(['paw', 'star']);
  });

  it('loads a failed template again on export', async () => {
    const vm = wrapper.vm.$refs.backPreview as any;
    await select('paw', 'plain');
    requests = [];
    const load = vm.loadSvgTemplate();
    const failure = expect(load).rejects.toThrow('SVG template was not loaded!');
    await respond('plain', 'fail');
    await failure;
    expect(isLoading()).toBe(false);
    expect(shownBack()).toBeUndefined();

    const failedExport = expect(exportedDesigns()).rejects.toThrow(FAILURE);
    await settle();
    await respond('plain', 'fail');
    await failedExport;

    const retriedExport = exportedDesigns();
    await settle();
    expect(isLoading()).toBe(true);
    await respond('plain');
    expect(await retriedExport).toEqual(['paw', 'plain']);
  });
});
