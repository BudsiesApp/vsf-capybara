import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';
import Vuex, { Store } from 'vuex';
import { bindCacheTags } from '@vue-storefront/core/cache-tags';
import { cartHooks } from '@vue-storefront/core/modules/cart/hooks';

import OBulkorderQuotationForm from './o-bulkorder-quotation-form.vue';

jest.mock('@storefront-ui/vue', () => ({ SfButton: {}, SfHeading: {}, SfRadio: {} }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/modules/catalog/helpers', () => ({ getProductGallery: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ PRODUCT_PRICE_DICTIONARY: 'product/priceDictionary' }));
jest.mock('src/modules/shared', () => ({ PriceHelper: {} }));
jest.mock('src/modules/vsf-storyblok-module/components', () => ({ components: {} }));
jest.mock('src/modules/vsf-storyblok-module', () => ({}));
jest.mock('src/modules/budsies', () => ({ BulkOrderStatus: { IN_PROGRESS: 'in-progress' }, BulkorderQuoteProductId: { PILLOW: 2, KEYCHAIN: 3, PLUSH_KEYCHAIN: 4, ACRYLIC_KEYCHAIN: 5 } }));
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
  const { methods } = (OBulkorderQuotationForm as any).options;
  const generalError = { type: 'danger', message: 'Something went wrong. Please try again.', action1: { label: 'OK' } };
  const onAdd = jest.fn();
  cartHooks.afterAddToCart(onAdd);

  function setUp ({ cartBefore = [] as any[], serverCart = [] as any[], choiceFails = false, cartToken = 'quote' } = {}) {
    const totals = deferred();
    const pull = jest.fn(() => true);
    const create = jest.fn();
    const choose = jest.fn();
    const notify = jest.fn();
    const store: Store<any> = new Vuex.Store({
      modules: {
        cart: {
          namespaced: true,
          state: { cartItems: cartBefore },
          getters: { getCartItems: state => state.cartItems, getCartToken: () => cartToken },
          actions: {
            create: () => create(),
            // Like the core pull: the server lines are stored first, then the totals refresh is awaited.
            async pullServerCart ({ state }) {
              if (!pull()) return false;

              state.cartItems = serverCart;
              await totals.promise;

              return true;
            }
          }
        },
        budsies: {
          namespaced: true,
          actions: {
            chooseBulkOrderQuote: async (_, payload) => {
              choose(payload);
              if (choiceFails) throw new Error('Error while choosing bulk order quote');
            }
          }
        },
        notification: { namespaced: true, actions: { spawnNotification: (_, notification) => notify(notification) } }
      }
    });
    const push = jest.fn();
    const form = {
      isSubmitting: false,
      quoteId: '7',
      selectedAddons: [] as any[],
      chosenQuote: undefined,
      sampleProduct: { sku: SAMPLE_SKU },
      validateAndGoToFirstError: async () => true,
      get3dRenderingAddonOptionValueId: () => 3,
      showError: methods.showError,
      $t: (text: string) => text,
      $store: store,
      $router: { push }
    };
    const submit = () => methods.submitQuote.call(form);

    return { submit, push, pull, totals, form, create, choose, notify };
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

  it.each([
    ['rejects', () => Promise.reject(new Error('Network error')), 'quote'],
    ['resolves without a cart', () => Promise.resolve({ resultCode: 500 }), '']
  ])('shows an error and does not choose the quote when the cart creation %s', async (_, createCart, cartToken) => {
    const { submit, push, form, create, choose, notify } = setUp({ cartToken });
    create.mockImplementation(createCart);

    await submit();

    expect(choose).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(notify.mock.calls).toEqual([[generalError]]);
    expect(form.isSubmitting).toBe(false);
  });

  it('shows an error when the choice fails', async () => {
    const { submit, push, pull, form, notify } = setUp({ choiceFails: true });

    await submit();

    expect(notify.mock.calls).toEqual([[generalError]]);
    expect(pull).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(onAdd).not.toHaveBeenCalled();
    expect(form.isSubmitting).toBe(false);
  });

  it('loads only the cart when the shopper tries again after a failed pull', async () => {
    const existing = line(10);
    const prototype = line(13);
    const { submit, push, pull, totals, form, choose, notify } = setUp({
      cartBefore: [existing],
      serverCart: [existing, prototype]
    });
    pull.mockReturnValueOnce(false);
    totals.resolve();

    await submit();

    expect(notify.mock.calls).toEqual([[{
      ...generalError,
      message: 'Your quote was selected, but your cart could not be loaded. Please try again.'
    }]]);
    expect(push).not.toHaveBeenCalled();
    expect(onAdd).not.toHaveBeenCalled();
    expect(form.isSubmitting).toBe(false);

    await submit();

    expect(choose.mock.calls).toEqual([[{ quoteId: 7, include3dRendering: false }]]);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.calls[0][0].cartItem).toBe(prototype);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['another quote', { quoteId: '8' }, { quoteId: 8, include3dRendering: false }],
    ['another add-on', { selectedAddons: [{ addonOptionValueId: 3 }] }, { quoteId: 7, include3dRendering: true }]
  ])('sends %s chosen after a failed pull', async (_, change, payload) => {
    const { submit, push, pull, totals, form, choose } = setUp({ serverCart: [line(13), line(14)] });
    pull.mockReturnValueOnce(false);
    totals.resolve();

    await submit();
    Object.assign(form, change);
    await submit();

    expect(choose.mock.calls).toEqual([[{ quoteId: 7, include3dRendering: false }], [payload]]);
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledTimes(1);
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

describe('Quotation data', () => {
  const PRODUCTION_STORY = 'blocks/bulk_quote_production_time_text';
  const INFO_STORY = 'blocks/bulk_order_quotation_page_more_info';
  const quotes = [{ id: 7, qty: 50, productionPrice: 2 }, { id: 8, qty: 100, productionPrice: 1 }];
  let tags: Set<string>;

  beforeEach(() => {
    tags = new Set();
    bindCacheTags(tags);
  });

  function createForm (loadStory: (slug: string) => Promise<any>, loadQuotes: () => Promise<any> = async () => quotes) {
    const store = new Vuex.Store<any>({
      state: { quotes: undefined, storyblok: { stories: {} } },
      getters: {
        'budsies/getBulkorderQuotes': state => () => state.quotes,
        'product/priceDictionary': () => ({})
      },
      mutations: {
        quotes: (state, value) => { state.quotes = value; },
        story: (state, { fullSlug, content }) => { Vue.set(state.storyblok.stories, fullSlug, { story: { content } }); }
      },
      actions: {
        'storyblok/loadStory': async ({ commit }, { fullSlug }) => commit('story', { fullSlug, content: await loadStory(fullSlug) }),
        'budsies/loadBulkorderQuotes': async ({ commit }) => commit('quotes', await loadQuotes())
      }
    });
    const Form = (OBulkorderQuotationForm as any).extend({
      components: {
        SfRadio: { props: ['value', 'selected'], render (h) { return h('input', { attrs: { value: this.value, 'data-selected': this.value === this.selected } }); } },
        SfButton: { render: h => h('button') },
        SfHeading: { render: h => h('h1') },
        Blok: { props: ['item'], render (h) { return h('aside', this.item.text); } },
        ValidationObserver: { render: h => h('div') }
      }
    });
    Object.assign(Form.prototype, { $t: (text: string) => text });
    return new Form({ store, propsData: { bulkorderInfo: { id: 1, statusId: undefined }, sampleProduct: { id: 1, sku: SAMPLE_SKU } } });
  }

  const flush = async () => { for (let i = 0; i < 20; i++) await Vue.nextTick(); };
  const failStories = (...failed: string[]) => async (slug: string) => {
    if (failed.includes(slug)) throw new Error('story failed');
    return { text: slug };
  };

  it.each([[[PRODUCTION_STORY]], [[INFO_STORY]], [[PRODUCTION_STORY, INFO_STORY]]])('keeps quotes selectable without %p', async failed => {
    const form = createForm(failStories(...failed)).$mount();
    await flush();
    expect(form.$el.querySelectorAll('._quote-row')).toHaveLength(2);
    expect(form.$el.querySelector('[data-selected]').value).toBe('7');
    form.$el.querySelectorAll('._quote-row')[1].click();
    expect(form.quoteId).toBe('8');
    for (const slug of [PRODUCTION_STORY, INFO_STORY]) {
      expect(form.$el.textContent.includes(slug)).toBe(!failed.includes(slug));
    }
  });

  it('shows quotes while the stories are still loading', async () => {
    const form = createForm(() => new Promise(() => {})).$mount();
    await flush();
    expect(form.quoteId).toBe('7');
  });

  it('reports the order whose quotes failed', async () => {
    const form = createForm(failStories(), () => Promise.reject(new Error('quotes failed')));
    const onFailed = jest.fn();
    form.$on('quotes-loading-failed', onFailed);
    form.$mount();
    await flush();
    expect(onFailed.mock.calls).toEqual([[1]]);
  });

  it('excludes only an incomplete server render from the cache', async () => {
    const html = await createRenderer().renderToString(createForm(failStories(INFO_STORY)));
    expect(html).toContain(PRODUCTION_STORY);
    expect(html).toContain('_quote-row');
    expect([...tags]).toEqual(['no-cache']);

    tags = new Set();
    bindCacheTags(tags);
    await createRenderer().renderToString(createForm(failStories()));
    expect(tags.size).toBe(0);
  });

  it('rejects the server render when quotes fail', async () => {
    const form = createForm(failStories(), () => Promise.reject(new Error('quotes failed')));
    await expect(createRenderer().renderToString(form)).rejects.toThrow('quotes failed');
  });
});
