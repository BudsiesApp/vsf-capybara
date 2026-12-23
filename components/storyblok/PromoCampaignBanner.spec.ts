import Vue from 'vue';
import { createLocalVue, RouterLinkStub, shallowMount, Wrapper } from '@vue/test-utils';
import Vuex, { Store } from 'vuex';

import { ImageBanner } from 'src/modules/promotion-platform/types/ImageBanner.interface';

import PromoCampaignBanner from './PromoCampaignBanner.vue';

jest.mock('src/modules/budsies', () => ({
  BaseImage: { name: 'BaseImage', render: (h: any) => h('img') }
}));

jest.mock('src/modules/vsf-storyblok-module', () => ({
  isUrlExternal: jest.requireActual('src/modules/vsf-storyblok-module/helpers/is-url-external').default
}));

jest.mock('src/modules/vsf-storyblok-module/components', () => {
  const actualVue = jest.requireActual('vue');

  return {
    Blok: (actualVue.default || actualVue).extend({
      props: { item: { type: Object, required: true } },
      data: () => ({ cssClasses: [], styles: {} }),
      methods: { onComponentContentUpdate: () => undefined }
    })
  };
});

Vue.use(Vuex);

const fullAddress = 'https://www.budsies.com/giftcards/';

// Magento delivers the tab setting as `'_blank'` or an empty string
type DeliveredImageBanner = Omit<Partial<ImageBanner>, 'target_blank'> & { target_blank: string };

async function createBanner (imageBanner: DeliveredImageBanner): Promise<Wrapper<Vue>> {
  const localVue = createLocalVue();
  localVue.use(Vuex);

  const wrapper = shallowMount(PromoCampaignBanner as any, {
    localVue,
    store: new Store({
      getters: {
        'promotionPlatform/campaignContent': () => ({ image_banner: imageBanner })
      }
    }),
    propsData: { item: {} },
    mocks: { $t: (value: string) => value },
    stubs: {
      'router-link': RouterLinkStub,
      'editor-block-icons': true
    }
  });

  await Vue.nextTick();
  await Vue.nextTick();

  return wrapper;
}

describe('PromoCampaignBanner', () => {
  let wrapper: Wrapper<Vue> | undefined;

  afterEach(() => {
    wrapper?.destroy();
    wrapper = undefined;
  });

  it.each([
    { linkUrl: fullAddress, targetBlank: '_blank' },
    { linkUrl: fullAddress, targetBlank: '' },
    { linkUrl: '/giftcards/', targetBlank: '_blank' },
    { linkUrl: '/giftcards/', targetBlank: '' },
    { linkUrl: '/giftcards/?utm_source=https://www.budsies.com/', targetBlank: '' }
  ])('links both images to $linkUrl with target_blank "$targetBlank"', async ({ linkUrl, targetBlank }) => {
    wrapper = await createBanner({ link_url: linkUrl, target_blank: targetBlank });

    const link = wrapper.find('._wrapper');
    const routerLink = wrapper.findComponent(RouterLinkStub);

    expect(link.element.tagName).toBe('A');

    if (linkUrl === fullAddress) {
      expect(routerLink.exists()).toBe(false);
      expect(link.attributes('href')).toBe(linkUrl);
    } else {
      expect(routerLink.props('to')).toBe(linkUrl);
    }

    expect(link.attributes('target')).toBe(targetBlank ? '_blank' : '_self');
    expect(link.attributes('aria-label')).toBe(
      targetBlank ? 'Promotional campaign banner opens in new tab' : undefined
    );
    expect(link.findAllComponents({ name: 'BaseImage' }).length).toBe(2);
  });

  it('shows the images without a link when the campaign has none', async () => {
    wrapper = await createBanner({ target_blank: '_blank' });

    expect(wrapper.find('._wrapper').element.tagName).toBe('DIV');
    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.findAllComponents({ name: 'BaseImage' }).length).toBe(2);
  });
});
