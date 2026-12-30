import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';

import OCreativityKitProductOrderForm from './CreativityKitProduct/o-creativity-kit-product-order-form.vue';
import OBudsiesPalsKitProductOrderForm from './o-budsies-pals-kit-product-order-form.vue';

jest.mock('@storefront-ui/vue', () => ({
  SfButton: {
    render (h) {
      return h('button', { attrs: { type: 'button' }, on: this.$listeners }, this.$slots.default);
    }
  },
  SfHeading: { render: h => h('h3') },
  SfSelect: { render: h => h('div') }
}));
jest.mock('vee-validate', () => ({
  extend: () => {},
  ValidationObserver: {
    render (h) {
      return h('div', this.$scopedSlots.default({ passes: submit => submit() }));
    }
  },
  ValidationProvider: { render: h => h('div') }
}));
jest.mock('vee-validate/dist/rules', () => ({ required: {} }));
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: { t: key => key } }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ PRODUCT_PRICE_DICTIONARY: 'prices' }));
jest.mock('src/modules/budsies', () => ({}));
jest.mock('src/modules/shared', () => ({
  PriceHelper: { getFinalPrice: () => 1 },
  ServerError: jest.requireActual('src/modules/shared/types/server-error').default
}));
jest.mock('theme/components/atoms/a-custom-product-quantity.vue', () => ({ render: h => h('div') }));
jest.mock('theme/components/atoms/a-product-price.vue', () => ({ render: h => h('div') }));
jest.mock('./CreativityKitProduct/m-creativity-kit-form-option.vue', () => ({ render: h => h('div') }));

const outOfStock = { type: 'error', message: 'The product is out of stock and cannot be added to the cart!' };
const unsafeQuantity = { type: 'warning', message: 'The system is not sure about the stock quantity (volatile).' };

async function submit (form, trigger: [string, string], addResult) {
  const dispatch = jest.fn(async action => action === 'cart/addItem' ? addResult : undefined);
  const push = jest.fn();
  const wrapper = mount(form, {
    propsData: { product: { id: 1, sku: 'kit' }, budsieProductPrice: 1, superizedAddonPrice: 1 },
    mocks: {
      $t: key => key,
      $store: { dispatch, commit: jest.fn(), getters: { prices: {} }, state: { product: {} } },
      $router: { push }
    }
  });
  await wrapper.find(trigger[0]).trigger(trigger[1]);
  for (let i = 0; i < 10; i++) await nextTick();

  const notifications = dispatch.mock.calls
    .filter(([action]) => action === 'notification/spawnNotification')
    .map(([, notification]: any[]) => notification);

  return { notifications, push, isSubmitting: (wrapper.vm as any).isSubmitting };
}

describe.each([
  ['creativity kit', OCreativityKitProductOrderForm, ['form', 'submit']],
  ['Budsies Pals kit', OBudsiesPalsKitProductOrderForm, ['button', 'click']]
] as [string, any, [string, string]][])('%s order form', (_, form, trigger) => {
  it('shows once why the kit was not added and stays open', async () => {
    const { notifications, push, isSubmitting } = await submit(form, trigger, { clientNotifications: [outOfStock] });

    expect(notifications).toEqual([{ type: 'danger', message: outOfStock.message, action1: { label: 'OK' } }]);
    expect(push).not.toHaveBeenCalled();
    expect(isSubmitting).toBe(false);
  });

  it('opens the cross-sells after an add with a warning', async () => {
    const { notifications, push } = await submit(form, trigger, {
      clientNotifications: [unsafeQuantity],
      savedItem: { item_id: 1 }
    });

    expect(notifications).toEqual([]);
    expect(push).toHaveBeenCalledWith({ name: 'cross-sells', params: { parentSku: 'kit' } });
  });
});
