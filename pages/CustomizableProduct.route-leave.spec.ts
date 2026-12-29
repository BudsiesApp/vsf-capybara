import { mount } from '@vue/test-utils';
import Vue, { ref, toRefs } from 'vue';
import VueRouter from 'vue-router';
import Vuex from 'vuex';

import {
  createRouteView,
  routeInjectionKey,
  routerInjectionKey,
  storeInjectionKey
} from '@vue-storefront/core/application-services';
import { useProductPage } from 'theme/helpers/use-product-page';

import Page from './CustomizableProduct.vue';

jest.mock('config', () => ({ products: {} }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, once: (fn) => fn }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $emit: jest.fn() } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/request-services', () => ({ useRequestServices: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({ PRODUCT_UNSET_CURRENT: 'UNSET' }));
jest.mock('@vue-storefront/core/modules/catalog-next/hooks', () => ({ catalogHooksExecutors: { productPageVisited: jest.fn() } }));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: (value) => value }));
jest.mock('src/modules/budsies', () => ({ ProductStructuredData: { render: h => h('div') } }));
jest.mock('src/modules/customization-system', () => ({ updateProductProductionTimeCustomizationData: product => product }));
jest.mock('src/modules/shared', () => ({ emitPageRenderedEvent: jest.fn(), getCanonicalUrl: jest.fn(), ProductEvent: {} }));
jest.mock('theme/helpers/use-existing-cart-item', () => ({ useExistingCartItem: jest.fn() }));
jest.mock('theme/components/customization-system/forms/placeholders/form-with-images-gallery-placeholder.vue', () => ({ render: h => h('i', { class: 'placeholder' }) }));
jest.mock('theme/components/customization-system/forms/placeholders/vertical-steps-form-placeholder.vue', () => ({ render: h => h('i') }));
jest.mock('theme/components/customization-system/forms/placeholders/phrase-pillow-form-placeholder.vue', () => ({ render: h => h('i') }));

Vue.use(Vuex);
Vue.use(VueRouter);

async function flush () {
  for (let i = 0; i < 10; i++) await Vue.nextTick();
}

async function openProduct () {
  const store = new Vuex.Store<any>({
    modules: {
      product: {
        namespaced: true,
        state: { current: null },
        getters: { getCurrentProduct: state => state.current },
        mutations: { UNSET: state => { state.current = null; }, SET: (state, product) => { state.current = product; } },
        actions: {
          loadProduct: async (_context, { parentSku }) => ({ sku: parentSku }),
          setCurrent: ({ commit }, product) => commit('SET', product)
        }
      },
      budsies: { namespaced: true, actions: { loadProductsRushAddons: () => {} } }
    }
  });
  const Form = { props: ['product'], render (h) { return h('b', { class: 'form' }, `${this.product.sku} ${this.$route.query.customization}`); } };
  const CustomizableProduct = { ...(Page as any), components: { ...(Page as any).components, FormWithImagesGallery: Form } };
  const OrderItem = {
    props: ['sku'],
    setup (props) {
      return useProductPage(toRefs(props as { sku: string }).sku, ref(false));
    },
    render (h) { return h('b', { class: 'order-item' }, this.isDataLoaded && this.currentProduct ? this.currentProduct.sku : 'loading'); }
  };
  const wizardProduct = jest.fn();
  const Wizard = { setup: () => { wizardProduct(store.getters['product/getCurrentProduct']); return {}; }, render: h => h('b') };
  const router = new VueRouter({
    mode: 'abstract',
    routes: [
      { path: '/order-item/', component: OrderItem as any, props: { sku: 'pillow' } },
      { path: '/pillow/', component: CustomizableProduct, props: { sku: 'pillow' } },
      { path: '/blanket/', component: CustomizableProduct, props: { sku: 'blanket' } },
      { path: '/rewrite/', beforeEnter: (_to, _from, next) => next('/pillow/?customization=front_design.paw') },
      { path: '/wizard/', component: Wizard }
    ]
  });
  const visit = async (location: string) => {
    await router.push(location).catch(error => {
      if (!VueRouter.isNavigationFailure(error)) throw error;
    });
    await flush();
  };
  await visit('/order-item/');
  const wrapper = mount({ render: h => h('div', [h('router-view')]) } as any, {
    router,
    store,
    provide: {
      [storeInjectionKey as symbol]: store,
      [routerInjectionKey as symbol]: router,
      [routeInjectionKey as symbol]: createRouteView(router)
    }
  });
  await flush();
  await visit('/pillow/?customization=front_design.paw');
  expect(wrapper.find('.form').text()).toBe('pillow front_design.paw');
  return { router, store, visit, wrapper, wizardProduct };
}

it('keeps the form after a rewrite to the open URL and a later query change', async () => {
  const { visit, wrapper } = await openProduct();
  const form = wrapper.find('.form').element;

  await visit('/rewrite/');
  await visit('/rewrite/');
  expect(wrapper.find('.form').element).toBe(form);

  await visit('/pillow/?customization=front_design.star');
  expect(wrapper.find('.form').element).toBe(form);
  expect(wrapper.find('.form').text()).toBe('pillow front_design.star');
  expect(wrapper.find('.placeholder').isVisible()).toBe(false);
});

it('loads the form of another product on the same page', async () => {
  const { visit, wrapper } = await openProduct();
  await visit('/blanket/?customization=product_design.a');
  expect(wrapper.find('.form').text()).toBe('blanket product_design.a');
});

it('lets the order item page load the same product again after Back', async () => {
  const { router, wrapper } = await openProduct();
  router.back();
  await flush();
  expect(wrapper.find('.order-item').text()).toBe('pillow');
});

it('clears the product before the next page is set up and only for its own departure', async () => {
  const { store, visit, wizardProduct } = await openProduct();
  await visit('/wizard/');
  expect(wizardProduct.mock.calls).toEqual([[null]]);

  store.commit('product/SET', { sku: 'wizard' });
  await visit('/order-item/');
  expect(store.getters['product/getCurrentProduct']).toEqual({ sku: 'pillow' });
  await visit('/wizard/');
  expect(store.getters['product/getCurrentProduct']).toEqual({ sku: 'pillow' });
});
