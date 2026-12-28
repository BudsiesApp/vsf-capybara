import { createLocalVue, mount } from '@vue/test-utils';
import Vue from 'vue';
import Vuex from 'vuex';
import AAddToCart from './a-add-to-cart.vue';
import ServerError from 'src/modules/shared/types/server-error';

jest.mock('@storefront-ui/vue', () => ({ SfButton: { render: (h: Vue.CreateElement) => h('button') } }));
jest.mock('@vue-storefront/core/filters/product-messages', () => ({ formatProductMessages: () => '' }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({
  notifications: { createNotification: (notification) => notification }
}));

const localVue = createLocalVue();
localVue.use(Vuex);

function mountButton (addItem: jest.Mock, notify: jest.Mock) {
  const store = new Vuex.Store({
    modules: {
      cart: { namespaced: true, getters: { isCartLocked: () => false }, actions: { addItem } },
      notification: { namespaced: true, actions: { spawnNotification: notify } }
    }
  });

  return mount(AAddToCart, {
    localVue,
    store,
    propsData: { product: { sku: 'collar' } },
    mocks: { $t: (text: string) => text }
  });
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

it('gives no feedback until the add is confirmed', async () => {
  let confirm!: (result: unknown) => void;
  const addItem = jest.fn(() => new Promise(resolve => { confirm = resolve; }));
  const notify = jest.fn();
  const wrapper = mountButton(addItem, notify);

  await wrapper.find('button').trigger('click');
  await flush();

  expect(notify).not.toHaveBeenCalled();

  confirm({ clientNotifications: [{ message: 'Product has been added to the cart!' }], savedItem: {} });
  await flush();

  expect(notify.mock.calls.map(([, notification]) => notification.message))
    .toEqual(['Product has been added to the cart!']);
  wrapper.destroy();
});

it.each([
  'Your cart is no longer available. Please add your items again.',
  'Something went wrong. Please try again.'
])('shows only the error when adding fails: %s', async (message) => {
  const notify = jest.fn();
  const wrapper = mountButton(jest.fn().mockRejectedValue(new ServerError(message)), notify);

  await wrapper.find('button').trigger('click');
  await flush();

  expect(notify.mock.calls.map(([, notification]) => notification))
    .toEqual([{ type: 'danger', message, timeToLive: 10000 }]);
  wrapper.destroy();
});
