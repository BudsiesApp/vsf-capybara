import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, ref } from 'vue';
import { storeInjectionKey } from '@vue-storefront/core/application-services';
import { updateProductProductionTimeCustomizationData } from 'src/modules/customization-system';
import { useAlterationProductsLoader } from './use-alteration-products-loader';
import { useOrderItemAlterationProductLoader } from './use-order-item-alteration-product-loader';

jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: jest.fn(() => jest.fn()) } }));
jest.mock('src/modules/customization-system', () => ({
  updateProductProductionTimeCustomizationData: jest.fn((product, store, options) => ({ ...product, destination: options.isDomestic }))
}));

const project = updateProductProductionTimeCustomizationData as jest.Mock;
const item = (id: number) => ({ item_id: id, extension_attributes: { alteration_product: { sku: 'bundle' } } });
const order = (id: number, address?: any) => ({ items: [item(id)], shipping_address: address });
const store = () => ({ getters: { 'product/getProductBySkuDictionary': { bundle: { id: 831 } } }, dispatch: jest.fn().mockResolvedValue(undefined) });

async function finishLoading () {
  for (let i = 0; i < 10; i++) await Promise.resolve();
  await nextTick();
}

describe('order alteration destination', () => {
  beforeEach(() => project.mockClear());

  it('projects shared bundle for each owning order and reacts to destination changes', async () => {
    const orders = ref<any[]>([order(1, { country_id: 'US' }), order(2, { country_id: 'CA' }), order(3, null), order(4, {}), order(5)]);
    let loader: ReturnType<typeof useAlterationProductsLoader>;
    const wrapper = mount(defineComponent({ setup () { loader = useAlterationProductsLoader(orders); return {}; }, render: h => h('div') }), {
      provide: { [storeInjectionKey as symbol]: store() }
    });
    await finishLoading();
    expect(Object.values(loader.alterationProductByOrderItemId.value).map((value: any) => value.destination)).toEqual([true, false, false, false, false]);
    orders.value[1].shipping_address.country_id = 'US';
    await nextTick();
    expect((loader.alterationProductByOrderItemId.value[2] as any).destination).toBe(true);
    orders.value.reverse();
    orders.value[0].items.push(item(6));
    await nextTick();
    expect((loader.alterationProductByOrderItemId.value[1] as any).destination).toBe(true);
    expect((loader.alterationProductByOrderItemId.value[6] as any).destination).toBe(false);
    wrapper.destroy();
  });

  it('waits for the owning order and updates for absent address, missing country and changed order', async () => {
    const currentItem = ref<any>(item(1));
    const currentOrder = ref<any>(undefined);
    let loader: ReturnType<typeof useOrderItemAlterationProductLoader>;
    const wrapper = mount(defineComponent({ setup () { loader = useOrderItemAlterationProductLoader(currentItem, currentOrder); return {}; }, render: h => h('div') }), {
      provide: { [storeInjectionKey as symbol]: store() }
    });
    expect(loader.alterationProduct.value).toBeUndefined();
    expect(project).not.toHaveBeenCalled();
    await finishLoading();
    for (const address of [null, undefined, {}, { country_id: 'CA' }, { country_id: 'US' }]) {
      currentOrder.value = order(1, address);
      await nextTick();
      expect((loader.alterationProduct.value as any).destination).toBe(address?.country_id === 'US');
    }
    wrapper.destroy();
  });

  it.each([
    ['orders list', () => {
      const orders = ref<any[]>([]);
      const loader = useAlterationProductsLoader(orders);
      return {
        getProduct: () => loader.alterationProductByOrderItemId.value[1],
        load: () => { orders.value = [order(1)]; return loader.loadAlterationProducts(); }
      };
    }],
    ['order item', () => {
      const orderItem = ref<any>(undefined);
      const loader = useOrderItemAlterationProductLoader(orderItem, ref<any>(order(1)));
      return {
        getProduct: () => loader.alterationProduct.value,
        load: () => { orderItem.value = item(1); return loader.loadAlterationProduct(); }
      };
    }]
  ])('returns a product already in the dictionary only after the Rush request finishes (%s)', async (_name, createLoader) => {
    let failRushRequest: (error: Error) => void = () => {};
    const rushStore = store();
    rushStore.dispatch.mockReturnValue(new Promise((resolve, reject) => { failRushRequest = reject; }));
    let loader: ReturnType<typeof createLoader>;
    const wrapper = mount(defineComponent({ setup () { loader = createLoader(); return {}; }, render: h => h('div') }), {
      provide: { [storeInjectionKey as symbol]: rushStore }
    });
    // Loading is started by hand so that the test can handle the failure
    // The loaders differ in whether they pass the failure on
    const failedLoad = loader.load().catch(() => undefined);
    await finishLoading();
    expect(loader.getProduct()).toBeUndefined();
    expect(project).not.toHaveBeenCalled();
    failRushRequest(new Error('Rush request failed'));
    await failedLoad;
    await finishLoading();
    expect(loader.getProduct()).toBeDefined();
    wrapper.destroy();
  });

  it('returns no product after a failed search until the Rush request finishes', async () => {
    let finishRushRequest: () => void = () => {};
    const searchStore = store();
    searchStore.dispatch.mockImplementation((action: string) => action === 'product/findProducts'
      ? Promise.reject(new Error('Search failed'))
      : new Promise<void>(resolve => { finishRushRequest = resolve; }));
    const otherItem = { item_id: 2, extension_attributes: { alteration_product: { sku: 'other' } } };
    const orders = ref<any[]>([{ items: [item(1), otherItem] }]);
    let loader: ReturnType<typeof useAlterationProductsLoader>;
    const wrapper = mount(defineComponent({ setup () { loader = useAlterationProductsLoader(orders); return {}; }, render: h => h('div') }), {
      provide: { [storeInjectionKey as symbol]: searchStore }
    });
    await finishLoading();
    expect(loader.alterationProductByOrderItemId.value).toEqual({});
    expect(project).not.toHaveBeenCalled();
    finishRushRequest();
    await finishLoading();
    expect(loader.alterationProductByOrderItemId.value[1]).toBeDefined();
    wrapper.destroy();
  });
});
