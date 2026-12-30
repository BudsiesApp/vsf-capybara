import Vuex from 'vuex';
import Vue from 'vue';
import { shallowMount } from '@vue/test-utils';
import { useRouter, useStore } from '@vue-storefront/core/application-services';
import { emitPageRenderedEvent } from 'src/modules/shared';

import Page from './PlushieProduct.vue';
import BlockStory from 'theme/components/molecules/m-block-story.vue';
import { PlushieType } from 'theme/interfaces/plushie.type';

jest.mock('@vue-storefront/core/application-services', () => ({
  useRouter: jest.fn(() => ({})),
  useStore: jest.fn()
}));
jest.mock('@vue-storefront/core/request-services', () => ({
  useRequestServices: () => ({ host: 'test' })
}));
jest.mock('src/modules/vsf-storyblok-module', () => ({
  ...require('src/modules/vsf-storyblok-module/composables/use-storyblok-readiness-tracker'),
  ...require('src/modules/vsf-storyblok-module/helpers/wait-for-storyblok-content-render.function')
}));
jest.mock('src/modules/shared', () => ({
  emitPageRenderedEvent: jest.fn(),
  ProductEvent: {},
  ProductPurchaseFlow: { CUSTOMIZE_LATER: 'later' }
}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $on: jest.fn(), $off: jest.fn(), $emit: jest.fn() }
}));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: value => value }));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  onlineHelper: { isOnline: true }
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: value => value }));
jest.mock('@storefront-ui/vue', () => ({ SfHeading: {} }));
async function flushRenderQueue (): Promise<void> {
  for (let turn = 0; turn < 5; turn++) {
    await Vue.nextTick();
  }
}
jest.mock('@vue-storefront/core/i18n', () => ({
  __esModule: true,
  default: { t: value => value }
}));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({
  __esModule: true,
  default: {},
  PRODUCT_UNSET_CURRENT: jest.fn(() => ({}))
}));
jest.mock('theme/helpers/use-existing-cart-item', () => ({
  __esModule: true,
  default: {},
  useExistingCartItem: () => ({ existingCartItem: require('vue').ref(undefined) })
}));
jest.mock('theme/components/customization-system/forms/creation-wizard-form.vue', () => ({
  __esModule: true,
  default: { name: 'CreationWizardForm', render: h => h('div') }
}));

it('removes the wizard as soon as the page is being left', async () => {
  (useStore as jest.Mock).mockReturnValue({ getters: {}, dispatch: jest.fn() });
  const wrapper = shallowMount(Page, {
    propsData: { plushieType: PlushieType.FOREVERS },
    mocks: { $store: { commit: jest.fn() } },
    stubs: { MBlockStory: true }
  });
  const wizard = () => wrapper.findComponent({ name: 'CreationWizardForm' }).exists();

  expect(wizard()).toBe(true);
  (Page as any).beforeRouteLeave.call(wrapper.vm, {}, {}, jest.fn());
  await Vue.nextTick();
  expect(wizard()).toBe(false);

  // the other wizard reuses the page
  await wrapper.setProps({ plushieType: PlushieType.GOLF_COVERS });
  expect(wizard()).toBe(true);
  wrapper.destroy();
});

it('brings the wizard back when history returns before the next page loads', async () => {
  const route = { path: '/forevers/create/' };
  (useStore as jest.Mock).mockReturnValue({ getters: {}, dispatch: jest.fn() });
  (useRouter as jest.Mock).mockReturnValueOnce({ currentRoute: route });
  const wrapper = shallowMount(Page, {
    propsData: { plushieType: PlushieType.FOREVERS },
    mocks: { $store: { commit: jest.fn() } },
    stubs: { MBlockStory: true }
  });
  const wizard = () => wrapper.findComponent({ name: 'CreationWizardForm' }).exists();
  const goThroughHistory = async (path: string) => {
    window.history.replaceState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
    await Vue.nextTick();
  };

  (Page as any).beforeRouteLeave.call(wrapper.vm, {}, route, jest.fn());
  await goThroughHistory('/gift-cards/');
  expect(wizard()).toBe(false);

  await goThroughHistory(route.path);
  expect(wizard()).toBe(true);
  // the page may have been opened by a store link: the draft must not be discarded now
  expect((wrapper.vm as any).canUsePersistedCustomizationState).toBe(true);
  wrapper.destroy();
});

it('reports cached Forevers to Golf to Forevers once per current type', async () => {
  Vue.use(Vuex);
  jest.useFakeTimers();

  const stories = Object.fromEntries(
    ['petsies_creation_page_top', 'golf_cover_creation_page_top'].map(slug => [
      `blocks/${slug}`,
      { story: { content: {} } }
    ])
  );
  const store = new Vuex.Store({
    actions: {
      'storyblok/loadStory': ({ state }, { fullSlug }) => state.storyblok.stories[fullSlug]?.story
    },
    state: { storyblok: { stories } }
  });

  (useStore as jest.Mock).mockReturnValue(store);
  (emitPageRenderedEvent as jest.Mock).mockClear();

  const wrapper = shallowMount(Page, {
    propsData: { plushieType: PlushieType.FOREVERS },
    store,
    stubs: { MBlockStory: BlockStory }
  });

  for (const [index, type] of [
    PlushieType.FOREVERS,
    PlushieType.GOLF_COVERS,
    PlushieType.FOREVERS
  ].entries()) {
    if (index) {
      await wrapper.setProps({ plushieType: type });
    }

    await flushRenderQueue();

    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(index);

    jest.runOnlyPendingTimers();
    await flushRenderQueue();

    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(index + 1);
  }
  wrapper.destroy();
  jest.useRealTimers();
});

jest.mock('src/modules/vsf-storyblok-module/components', () => ({
  components: { block: { render: h => h('div') } },
  loadStoryblokComponentGroup: jest.fn().mockResolvedValue(undefined),
  StoryblokComponentGroup: { CORE: 'core' }
}));
