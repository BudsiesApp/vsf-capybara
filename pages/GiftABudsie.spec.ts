import ServerError from 'src/modules/shared/types/server-error';
import { mount } from '@vue/test-utils';
import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';
import GiftABudsie from './GiftABudsie.vue';
import { constructorDesignIds } from 'src/modules/gift-card/helpers/constructor-designs';
import routes from 'theme/router';

const mockPush = jest.fn().mockResolvedValue(undefined);
const mockDispatch = jest.fn().mockResolvedValue({});
const mockEvents: Record<string, Function> = {};
const mockProduct = (id: number, sku: string, regular: number, special: number | null = null) => ({ id, sku, regular_price: regular, price_incl_tax: special ?? regular, special_price: special });
const mockValues = (skus: string[]) => [{ optionData: { values: skus.map(sku => ({ sku, name: sku, description: '<p>description</p>', thumbnailUrl: '/image.png', price: 89 })) } }];
const mockProducts: any = {
  CustomBudsie1_bundle: { ...mockProduct(1, 'CustomBudsie1_bundle', 169, 139), customizations: mockValues(['faux_furs', 'sneak_peek']) },
  CustomSelfie_bundle: { ...mockProduct(2, 'CustomSelfie_bundle', 159.95, 129.95), customizations: mockValues(['sneak_peek', 'recordable_voice']) },
  faux_furs: mockProduct(3, 'faux_furs', 15), sneak_peek: mockProduct(4, 'sneak_peek', 69), recordable_voice: mockProduct(5, 'recordable_voice', 17),
  am_gift_card: { id: 740, sku: 'am_gift_card', am_open_amount_max: 10, gift_card_images_data: [{ id: 4, title: 'Card', image_path: '/card.png', width: 580, height: 259, elements: [{ name: 'balance', pos_x: 10, pos_y: 20, width: 100, height: 50 }] }] }
};
const mockGetters: any = Vue.observable({ 'product/getProductBySkuDictionary': mockProducts, 'currency/getActiveCurrency': { symbol: '$' }, 'currency/getCurrencyExchangeRate': 1, 'user/isLoggedIn': false, 'persistedCustomerData/firstName': '', 'persistedCustomerData/lastName': '' });
const mockStore = { getters: mockGetters, dispatch: mockDispatch };

jest.mock('@vue-storefront/core/application-services', () => ({ useStore: () => mockStore, useRouter: () => ({ push: mockPush }), useI18n: () => ({ t: (key: string, vars: any = {}) => key.replace(/\{(\w+)\}/g, (_: string, name: string) => vars[name]) }) }));
jest.mock('vee-validate/dist/rules', () => ({ required: { computesRequired: true, validate: (value: string) => ({ valid: !!value, required: true }) }, email: { validate: (value: string) => /.+@.+\..+/.test(value) } }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ __esModule: true, default: { $on: (name: string, fn: Function) => { mockEvents[name] = fn; }, $off: (name: string) => { delete mockEvents[name]; } } }));
jest.mock('@vue-storefront/core/helpers', () => ({ getThumbnailPath: (path: string) => path }));
jest.mock('@vue-storefront/core/helpers/price', () => ({
  getProductDefaultPrice: (p: any) => ({ regular: p.regular_price, special: p.special_price }),
  formatPrice: (n: number, symbol: string) => `${symbol}${n.toFixed(2)}`
}));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: (s: string) => s }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: (route: any) => route }));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency/getActiveCurrency', GET_CURRENCY_EXCHANGE_RATE: 'currency/getCurrencyExchangeRate' }));
jest.mock('src/modules/persisted-customer-data', () => ({ PERSISTED_CUSTOMER_FIRST_NAME: 'persistedCustomerData/firstName', PERSISTED_CUSTOMER_LAST_NAME: 'persistedCustomerData/lastName' }));
jest.mock('src/modules/shared', () => ({ emitPageRenderedEvent: jest.fn() }));
jest.mock('src/modules/vsf-storyblok-module', () => jest.requireActual('src/modules/vsf-storyblok-module/composables/use-storyblok-readiness-tracker'));
jest.mock('theme/components/molecules/m-block-story.vue', () => ({ name: 'MBlockStory', props: ['storySlug'], render (h: any) { return h('div', { attrs: { 'data-story': this.storySlug } }); } }));
jest.mock('theme/helpers/use-product-form-layout', () => ({ LayoutType: {} }));

(global as any).ResizeObserver = class { public observe () {} public disconnect () {} };

async function renderPage () {
  const wrapper = mount(GiftABudsie, { mocks: { $t: (key: string) => key } });
  await Vue.nextTick();
  await Vue.nextTick();
  return wrapper;
}

describe('Gift a Budsie page', () => {
  beforeEach(() => {
    mockDispatch.mockReset().mockResolvedValue({}); mockPush.mockClear();
    mockGetters['currency/getCurrencyExchangeRate'] = 1;
    mockGetters['currency/getActiveCurrency'] = { symbol: '$' };
    mockGetters['user/isLoggedIn'] = false;
    mockGetters['persistedCustomerData/firstName'] = '';
    mockGetters['persistedCustomerData/lastName'] = '';
    mockGetters['product/getProductBySkuDictionary'] = mockProducts;
  });

  it('exposes a lazy route', () => {
    expect(routes.find(route => route.name === 'gift-a-budsie')).toMatchObject({ path: '/gift-a-budsie/', component: expect.any(Function) });
  });

  it('server-renders the default constructor after asyncData loads the catalog', async () => {
    const previous = (Vue.prototype as any).$t;
    (Vue.prototype as any).$t = (key: string) => key;
    mockGetters['product/getProductBySkuDictionary'] = {};
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    mockDispatch.mockImplementation(async (name: string) => {
      if (name === 'product/findProducts') mockGetters['product/getProductBySkuDictionary'] = mockProducts;
    });
    try {
      await ((GiftABudsie as any).options || GiftABudsie).asyncData({ store: mockStore });
      const html = await createRenderer().renderToString(new Vue({ render: h => h(GiftABudsie) }));
      expect(html).toContain('constructor-country');
      expect(html).toContain('Budsie');
      expect(html).toContain('Selfie');
      expect(html).toContain('$154.95');
      expect(html).toContain('America/New_York');
      expect(html).not.toContain('Sam Example');
    } finally {
      (Vue.prototype as any).$t = previous;
    }
  });

  it('updates the valuation, retains choices between steps and uses one generated coverage sentence', async () => {
    const wrapper = await renderPage();
    expect(wrapper.find('[data-story="gift_a_budsie_page_top"]').exists()).toBe(true);
    expect(wrapper.find('[data-story="gift_a_budsie_page_bottom"]').exists()).toBe(true);
    expect(wrapper.findAll('#constructor-quantity option')).toHaveLength(5);
    expect((wrapper.find('#constructor-upgrades').element as HTMLInputElement).checked).toBe(false);
    await wrapper.find('#constructor-quantity').setValue('2');
    await wrapper.find('#constructor-upgrades').setChecked();
    expect(wrapper.text()).toContain('$468.90');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(wrapper.text()).toContain('Covers two Budsies, each with faux_furs and sneak_peek, plus shipping to the United States.');
    await wrapper.find('button._back').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect(wrapper.find('input[name="sender_email"]').exists()).toBe(false);
    wrapper.destroy();
  });

  it('shows what the upgrades add and every summary amount with cents', async () => {
    const wrapper = await renderPage();
    expect(wrapper.find('._upgrade-switch').text()).toContain('+ $84.00');
    expect(wrapper.find('._upgrade-switch').text()).not.toContain('each');
    await wrapper.find('#constructor-quantity').setValue('2');
    expect(wrapper.find('._upgrade-switch').text()).toContain('each');
    expect(wrapper.find('._summary').text()).toContain('$278.00');
    expect(wrapper.find('._summary').text()).toContain('$22.90');
    wrapper.destroy();
  });

  it('adds no page notification when the cart reported a server rejection', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    mockDispatch.mockImplementation((name: string) => name === 'cart/addItem' ? Promise.reject(new ServerError('rejected')) : Promise.resolve({}));
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('notification/spawnNotification', expect.anything());
    wrapper.destroy();
  });

  it('waits for both story slots and page data without remounting the story components', async () => {
    const emitPageRenderedEvent = require('src/modules/shared').emitPageRenderedEvent as jest.Mock;
    emitPageRenderedEvent.mockClear();
    const wrapper = await renderPage();
    const stories = wrapper.findAllComponents({ name: 'MBlockStory' });
    const top = stories.at(0);
    const bottom = stories.at(1);
    top.vm.$emit('story-rendered', ['blocks/gift_a_budsie_page_top']);
    await Vue.nextTick();
    expect(emitPageRenderedEvent).not.toHaveBeenCalled();
    bottom.vm.$emit('story-rendered', ['blocks/gift_a_budsie_page_bottom']);
    await Vue.nextTick();
    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(1);
    expect(wrapper.findAllComponents({ name: 'MBlockStory' }).at(0).vm).toBe(top.vm);
    expect(wrapper.findAllComponents({ name: 'MBlockStory' }).at(1).vm).toBe(bottom.vm);
    wrapper.destroy();
  });

  it('validates required fields and sends one card, preventing concurrent submissions', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    const add = wrapper.find('[data-submit]');
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('invalid');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.text()).toContain('Enter a valid email address.');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-message').setValue('x'.repeat(240));
    expect(wrapper.find('#constructor-message').attributes('maxlength')).toBe('240');
    expect(wrapper.text()).toContain('Characters remaining: 0');
    let finish: (value: any) => void = () => {};
    mockDispatch.mockImplementation((name: string) => name === 'cart/addItem' ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({}));
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    await add.trigger('click');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')).toHaveLength(1);
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.objectContaining({ productToAdd: expect.objectContaining({ qty: 1, product_option: { extension_attributes: { am_giftcard_options: expect.objectContaining({ am_giftcard_amount_custom: 154.95, am_giftcard_recipient_name: 'Alex', am_giftcard_covers: 'Covers one Budsie, plus shipping to the United States.' }) } } }) }));
    finish({});
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockPush).toHaveBeenCalledWith({ name: 'detailed-cart' });
    wrapper.destroy();
  });

  it('updates sender on session and auth events and removes listeners on destroy', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Sam Example');
    mockGetters['persistedCustomerData/firstName'] = 'Alex';
    mockEvents['session-after-started']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Alex Example');
    mockGetters['persistedCustomerData/firstName'] = 'Jamie';
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Jamie Example');
    mockGetters['user/isLoggedIn'] = false;
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('');
    wrapper.destroy();
    expect(Object.keys(mockEvents)).toHaveLength(0);
  });

  it('keeps the selected time zone when the shipping country changes', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-timezone').setValue('Asia/Kolkata');
    await wrapper.find('button._back').trigger('click');
    await wrapper.find('#constructor-country').setValue('CA');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('#constructor-timezone').element as HTMLSelectElement).value).toBe('Asia/Kolkata');
    wrapper.destroy();
  });

  it('retains a design only while it belongs to the selected plush and is assigned', async () => {
    const previousBudsie = constructorDesignIds.budsie;
    const previousSelfie = constructorDesignIds.selfie;
    constructorDesignIds.budsie = [4, 6];
    constructorDesignIds.selfie = [6];
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, gift_card_images_data: [4, 6, 10].map(id => ({ id, title: `Card ${id}`, image_path: '/card.png', width: 580, height: 259, elements: [] })) } };
    const wrapper = await renderPage();
    expect((wrapper.vm as any).designId).toBe(4);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('input[name="design"][value="6"]').setChecked();
    await wrapper.find('button._back').trigger('click');
    await wrapper.find('input[name="plush"][value="selfie"]').setChecked();
    await Vue.nextTick();
    expect((wrapper.vm as any).designId).toBe(6);
    expect(((wrapper.vm as any).designs as any[]).map(design => design.id)).toEqual([6]);
    constructorDesignIds.budsie = [4];
    await wrapper.find('input[name="plush"][value="budsie"]').setChecked();
    await Vue.nextTick();
    expect((wrapper.vm as any).designId).toBe(4);
    wrapper.destroy();
    constructorDesignIds.budsie = previousBudsie;
    constructorDesignIds.selfie = previousSelfie;
  });

  it('does not value or submit a gift when a configured upgrade product is missing', async () => {
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, sneak_peek: undefined };
    const wrapper = await renderPage();
    expect(wrapper.text()).toContain('Gift options could not be loaded. Please try again later.');
    expect(wrapper.find('[data-next]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('$174.95');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    wrapper.destroy();
  });

  it('converts displayed amounts but not the preview or submitted USD amount, and retains input after rejection', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 2;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const wrapper = await renderPage();
    expect(wrapper.text()).toContain('€309.90');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-preview').text()).toContain('$154.95');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    mockDispatch.mockImplementation((name: string) => name === 'cart/addItem' ? Promise.reject(new Error('rejected')) : Promise.resolve({}));
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.objectContaining({ productToAdd: expect.objectContaining({ product_option: { extension_attributes: { am_giftcard_options: expect.objectContaining({ am_giftcard_amount_custom: 154.95 }) } } }) }));
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', expect.objectContaining({ type: 'danger' }));
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect(mockPush).not.toHaveBeenCalled();
    wrapper.destroy();
  });
});
