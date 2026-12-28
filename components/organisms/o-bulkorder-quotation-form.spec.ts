import Vue from 'vue';
import Vuex, { Store } from 'vuex';
import { cartHooks } from '@vue-storefront/core/modules/cart/hooks';

import OBulkorderQuotationForm from './o-bulkorder-quotation-form.vue';

jest.mock('@storefront-ui/vue', () => ({ SfButton: {}, SfHeading: {}, SfRadio: {} }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({ getProductGallery: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ PRODUCT_PRICE_DICTIONARY: 'product/priceDictionary' }));
jest.mock('src/modules/shared', () => ({ PriceHelper: {} }));
jest.mock('src/modules/vsf-storyblok-module/components', () => ({ components: {} }));
jest.mock('src/modules/vsf-storyblok-module', () => ({}));
jest.mock('src/modules/budsies', () => ({ BulkOrderStatus: {}, BulkorderQuoteProductId: {} }));
jest.mock('theme/helpers/use-form-validation', () => ({ useFormValidation: () => ({}) }));
jest.mock('theme/components/molecules/m-addons-selector.vue', () => ({}));
jest.mock('theme/components/molecules/m-form-errors.vue', () => ({}));

Vue.use(Vuex);

const SAMPLE_SKU = 'keychainBulkSample_bundle';
const totalsDto = { final_price: 25, regular_price: 25 };

function deferred () {
  let resolveDeferred!: () => void;
  const promise = new Promise<void>(resolve => { resolveDeferred = resolve; });
  return { promise, resolve: resolveDeferred };
}

function line (serverItemId: number, sku = SAMPLE_SKU) {
  return {
    sku,
    qty: 1,
    server_item_id: serverItemId,
    server_cart_id: 'quote',
    extension_attributes: { budsies_quote_item_totals: { ...totalsDto, item: serverItemId } }
  };
}

describe('Get Sample Prototype', () => {
  const onAdd = jest.fn();
  cartHooks.afterAddToCart(onAdd);

  function setUp ({ cartBefore = [] as any[], serverCart = [] as any[], choiceFails = false } = {}) {
    const totals = deferred();
    const pull = jest.fn();
    const store: Store<any> = new Vuex.Store({
      modules: {
        cart: {
          namespaced: true,
          state: { cartItems: cartBefore },
          getters: { getCartItems: state => state.cartItems },
          actions: {
            create: () => undefined,
            // Like the core pull: the server lines are stored first, then the totals refresh is awaited.
            async pullServerCart ({ state }) {
              pull();
              state.cartItems = serverCart;
              await totals.promise;
            }
          }
        },
        budsies: {
          namespaced: true,
          actions: {
            chooseBulkOrderQuote: async () => {
              if (choiceFails) throw new Error('Error while choosing bulk order quote');
            }
          }
        }
      }
    });
    const push = jest.fn();
    const form = {
      isSubmitting: false,
      quoteId: '7',
      selectedAddons: [],
      sampleProduct: { sku: SAMPLE_SKU },
      validateAndGoToFirstError: async () => true,
      get3dRenderingAddonOptionValueId: () => undefined,
      $store: store,
      $router: { push }
    };
    const submit = () => (OBulkorderQuotationForm as any).options.methods.submitQuote.call(form);

    return { submit, push, pull, totals, form };
  }

  beforeEach(() => onAdd.mockClear());

  it('opens the cart after the pull and reports the new prototype line once before routing', async () => {
    const existing = line(10);
    const unrelated = line(11, 'otherProduct_bundle');
    const restoredSameSku = line(12);
    const prototype = line(13);
    const { submit, push, pull, totals } = setUp({
      cartBefore: [existing],
      serverCart: [existing, unrelated, restoredSameSku, prototype]
    });

    const submitted = submit();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(pull).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(onAdd).not.toHaveBeenCalled();

    totals.resolve();
    await submitted;

    expect(push).toHaveBeenCalledWith({ name: 'detailed-cart' });
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.invocationCallOrder[0]).toBeLessThan(push.mock.invocationCallOrder[0]);

    const { cartItem, savedItem } = onAdd.mock.calls[0][0];
    expect(cartItem).toBe(prototype);
    expect(savedItem).toEqual({
      item_id: 13,
      quote_id: 'quote',
      sku: SAMPLE_SKU,
      qty: 1,
      extension_attributes: { budsies_quote_item_totals: prototype.extension_attributes.budsies_quote_item_totals }
    });
  });

  it('stays silent when the choice fails', async () => {
    const { submit, push, pull, form } = setUp({ choiceFails: true });

    await expect(submit()).rejects.toThrow('Error while choosing bulk order quote');

    expect(pull).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(onAdd).not.toHaveBeenCalled();
    expect(form.isSubmitting).toBe(false);
  });

  it('stays silent when the pulled cart has no new prototype line', async () => {
    const existing = line(10);
    const { submit, push, totals } = setUp({ cartBefore: [existing], serverCart: [existing, line(14, 'otherProduct_bundle')] });
    totals.resolve();

    await submit();

    expect(push).toHaveBeenCalledTimes(1);
    expect(onAdd).not.toHaveBeenCalled();
  });
});
