import { mount } from '@vue/test-utils';
import Vue from 'vue';
import Vuex from 'vuex';
import OrderSummary from './OrderSummary.vue';

jest.mock('@storefront-ui/vue', () => ({
  SfLoader: { props: ['loading'], render (h) { return h('div', { class: 'sf-loader' }); } },
  SfHeading: { render: h => h('h2') },
  SfButton: { render (h) { return h('button', this.$slots.default); } }
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: jest.fn() }));
jest.mock('@vue-storefront/core/lib/modules', () => ({ registerModule: jest.fn() }));
jest.mock('src/modules/payment-braintree', () => ({ Braintree: {} }));
jest.mock('@vue-storefront/core/modules/cart', () => ({ IS_CART_UPDATING: 'cart/IS_CART_UPDATING' }));
jest.mock('theme/components/atoms/a-promo-code.vue', () => ({ render: h => h('div') }));
jest.mock('theme/components/molecules/m-price-summary.vue', () => ({ render: h => h('div') }));
jest.mock('theme/components/checkout/express-checkout-buttons.vue', () => ({ render: h => h('div') }));

Vue.use(Vuex);

describe('DetailedCart OrderSummary totals loader', () => {
  function mountSummary (state: { isCartUpdating?: boolean, isTotalsSettling?: boolean, hasTotals?: boolean }) {
    const store = new Vuex.Store({
      modules: {
        cart: {
          namespaced: true,
          state: { isCartUpdating: false, isTotalsSettling: false, hasTotals: false, ...state },
          getters: {
            IS_CART_UPDATING: s => s.isCartUpdating,
            isTotalsSettling: s => s.isTotalsSettling,
            getPaymentTotals: s => s.hasTotals ? { base_grand_total: 70 } : null
          }
        }
      }
    });

    return { store, wrapper: mount(OrderSummary, { store, mocks: { $t: (text: string) => text } }) };
  }

  const isLoaderActive = (wrapper) => wrapper.find('.sf-loader').exists() && wrapper.find('.sf-loader').vm.loading;

  it('keeps the loader from a cart update into a refresh without totals, then releases it', async () => {
    const { store, wrapper } = mountSummary({ isCartUpdating: true, isTotalsSettling: false });
    expect(isLoaderActive(wrapper)).toBe(true);

    store.state.cart.isTotalsSettling = true;
    store.state.cart.isCartUpdating = false;
    await wrapper.vm.$nextTick();
    expect(isLoaderActive(wrapper)).toBe(true);

    store.state.cart.hasTotals = true;
    store.state.cart.isTotalsSettling = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.sf-loader').exists()).toBe(false);
  });

  it('releases the loader when the refresh fails without totals', async () => {
    const { store, wrapper } = mountSummary({ isTotalsSettling: true });
    expect(isLoaderActive(wrapper)).toBe(true);

    store.state.cart.isTotalsSettling = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.sf-loader').exists()).toBe(false);
  });

  it('does not show the loader for a refresh while totals are usable', () => {
    const { wrapper } = mountSummary({ isTotalsSettling: true, hasTotals: true });
    expect(wrapper.find('.sf-loader').exists()).toBe(false);
  });

  it('shows the loader for a cart update while totals are usable', () => {
    const { wrapper } = mountSummary({ isCartUpdating: true, hasTotals: true });
    expect(isLoaderActive(wrapper)).toBe(true);
  });
});
