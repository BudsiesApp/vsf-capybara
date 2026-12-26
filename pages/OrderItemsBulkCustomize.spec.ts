import { shallowMount } from '@vue/test-utils';
import Vue, { nextTick } from 'vue';
import { i18nInjectionKey, routerInjectionKey, storeInjectionKey } from '@vue-storefront/core/application-services';
import { fetchOrderItemsCustomizationsStates } from 'src/modules/customization-system';

import OrderItemsBulkCustomize from './OrderItemsBulkCustomize.vue';

jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@storefront-ui/vue', () => ({ SfHeading: { name: 'SfHeading', props: ['title', 'level'], render: h => h('div') } }));
jest.mock('src/modules/customization-system', () => ({ fetchOrderItemsCustomizationsStates: jest.fn() }));
jest.mock('src/modules/shared', () => jest.requireActual('src/modules/shared/types/budsie-status'));
jest.mock('theme/components/customization-system/forms/order-items-bulk-customization-form.vue', () => ({ name: 'BulkForm', props: ['orderItemsCustomizationFormsData', 'isDisabled'], render: h => h('div') }));
jest.mock('theme/components/customization-system/forms/placeholders/vertical-steps-form-placeholder.vue', () => ({ name: 'Placeholder', render: h => h('div') }));

const { BudsieStatus } = jest.requireActual('src/modules/shared/types/budsie-status');
const ERROR = 'Something went wrong. Please try again.';
const EMPTY = 'No Customizable Order Items Found';

const draft = (id: number, sku: string, isDone = false) => ({
  id, product_sku: sku, status_id: isDone ? BudsieStatus.AWAITING_CUSTOMIZATION + 1000 : BudsieStatus.AWAITING_CUSTOMIZATION
});

async function setup (products: Record<string, any> = { dog: { sku: 'dog', name: 'Dog' } }) {
  const findProducts = jest.fn().mockResolvedValue({ items: [] });
  const notify = jest.fn();
  const replace = jest.fn();
  const getters = Vue.observable({ 'product/getProductBySkuDictionary': products });
  const store = {
    getters,
    dispatch: jest.fn((action, payload) => action === 'product/findProducts' ? findProducts(payload) : notify(payload))
  };
  const flush = async () => { for (let i = 0; i < 10; i++) await nextTick(); };
  const wrapper = shallowMount(OrderItemsBulkCustomize, {
    propsData: { orderItemIds: ['1', '2'] },
    provide: {
      [storeInjectionKey as symbol]: store,
      [routerInjectionKey as symbol]: { replace },
      [i18nInjectionKey as symbol]: { t: (key: string) => key }
    },
    mocks: { $t: (key: string) => key },
    stubs: { RouterLink: true, BulkForm: false, SfHeading: false, OrderItemsBulkCustomizationForm: false }
  });
  await flush();
  const form = () => wrapper.findComponent({ name: 'BulkForm' });
  return {
    findProducts, notify, replace, wrapper, form,
    titles: () => wrapper.findAllComponents({ name: 'SfHeading' }).wrappers.map(heading => heading.props('title')),
    confirm: async () => { form().vm.$emit('confirmed'); await flush(); }
  };
}

describe('OrderItemsBulkCustomize', () => {
  const load = jest.mocked(fetchOrderItemsCustomizationsStates) as jest.Mock;

  beforeEach(() => load.mockReset());

  it('shows the general error when unknown items are rejected', async () => {
    load.mockRejectedValue(new Error('unknown'));
    const { form, notify, replace, titles, wrapper } = await setup();
    expect(titles()).toContain(ERROR);
    expect(titles()).not.toContain(EMPTY);
    expect(form().exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'Placeholder' }).exists()).toBe(false);
    expect(notify).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('keeps the same form and its list when a reload fails, then follows a later success', async () => {
    load.mockResolvedValueOnce([draft(1, 'dog'), draft(2, 'dog')]);
    const { confirm, findProducts, form, notify, replace, titles } = await setup();
    const mountedForm = form().vm;
    const items = form().props('orderItemsCustomizationFormsData');
    expect(findProducts).not.toHaveBeenCalled();

    load.mockResolvedValueOnce([draft(1, 'dog', true), draft(2, 'cat', true)]);
    findProducts.mockRejectedValueOnce(new Error('search failed'));
    await confirm();
    expect(form().vm).toBe(mountedForm);
    expect(form().props()).toMatchObject({ orderItemsCustomizationFormsData: items, isDisabled: false });
    expect(notify.mock.calls).toEqual([[expect.objectContaining({ type: 'danger', message: ERROR })]]);
    expect(titles()).not.toContain(EMPTY);
    expect(replace).not.toHaveBeenCalled();

    load.mockResolvedValueOnce([draft(1, 'dog', true), draft(2, 'dog')]);
    await confirm();
    expect(replace).not.toHaveBeenCalled();
    expect(form().vm).toBe(mountedForm);
  });

  it('shows the empty state without a redirect when all products are discontinued', async () => {
    load.mockResolvedValueOnce([draft(1, 'dog')]).mockResolvedValueOnce([draft(1, 'gone', true)]);
    const { confirm, findProducts, form, replace, titles } = await setup();
    await confirm();
    expect(findProducts).toHaveBeenCalledTimes(1);
    expect(form().exists()).toBe(false);
    expect(titles()).toContain(EMPTY);
    expect(replace).not.toHaveBeenCalled();
  });

  it('opens order history when the remaining items are complete', async () => {
    load.mockResolvedValue([draft(1, 'dog', true), draft(2, 'gone')]);
    const { confirm, replace } = await setup();
    await confirm();
    expect(replace.mock.calls).toEqual([[{ name: 'orders-history' }]]);
  });
});
