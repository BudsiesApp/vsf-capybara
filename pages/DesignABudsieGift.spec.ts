import { mount } from '@vue/test-utils';
import Vue from 'vue';
import { useStore, useRouter } from '@vue-storefront/core/application-services';
import productsEquals from '@vue-storefront/core/modules/cart/helpers/productsEquals';
import { getCartItemGiftDetails } from 'theme/helpers/cart-item-gift-details';
import Gift from './DesignABudsieGift.vue';
import GiftVideo from './design-a-budsie-gift/GiftVideo.vue';
import Landing from './DesignABudsieGiftLanding.vue';

jest.mock('src/modules/vsf-storyblok-module', () => jest.requireActual('src/modules/vsf-storyblok-module/helpers/storyblok-asset-url'));

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: jest.fn(), useRouter: jest.fn(), useI18n: () => ({ t: (key: string, values = {}) => key.replace(/\{(\w+)\}/g, (_, name) => values[name]) })
}));
jest.mock('@vue-storefront/core/modules/catalog', () => ({ PRODUCT_PRICE_DICTIONARY: 'prices' }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: route => route }));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency', GET_CURRENCY_EXCHANGE_RATE: 'rate' }));
jest.mock('src/modules/shared', () => ({
  MimeTypeValue: {},
  emitPageRenderedEvent: jest.fn(),
  PriceHelper: { getFinalPrice: ({ special, regular }) => special ?? regular }
}));
jest.mock('uuid', () => ({ v1: () => 'id' }));
jest.mock('src/modules/budsies', () => ({
  BaseImage: require('src/modules/budsies/components/BaseImage.vue').default
}));
jest.mock('src/modules/customization-system', () => ({ isEmailCustomization: () => false, isFileUploadValue: () => false }));
jest.mock('vee-validate/dist/rules', () => require('vee-validate/dist/rules.umd.js'));
jest.mock('theme/helpers/get-current-theme-class', () => () => 'budsies');
jest.mock('src/modules/error-logging', () => ({ logAutocompleteOptionNotFound: jest.fn() }));
jest.mock('@storefront-ui/vue/src/utilities/mobile-observer', () => ({
  mapMobileObserver: () => ({ isMobile: () => false }), unMapMobileObserver: jest.fn()
}));
jest.mock('@storefront-ui/vue', () => ({
  SfHeading: { props: ['title', 'level'], render (h) { return h('header', [h(`h${this.level}`, this.title)]); } },
  SfChevron: { render: h => h('span') },
  SfButton: {
    props: ['disabled'],
    render (h) { return h('button', { attrs: { disabled: this.disabled } }, this.$slots.default); }
  },
  SfInput: {
    inheritAttrs: false,
    props: ['value', 'name', 'type', 'valid', 'errorMessage', 'required'],
    render (h) {
      return h('div', { class: 'sf-input' }, [
        h('input', {
          attrs: { id: this.name, name: this.name, type: this.type, 'aria-invalid': String(!this.valid) },
          domProps: { value: this.value },
          on: { input: event => this.$emit('input', event.target.value) }
        }),
        !this.valid && h('div', this.errorMessage)
      ]);
    }
  },
  SfRadio: {
    props: ['selected', 'value', 'name', 'label'],
    render (h) {
      return h('label', [
        h('input', {
          attrs: { type: 'radio', name: this.name, value: this.value },
          domProps: { checked: this.selected === this.value },
          on: { input: () => this.$emit('input', this.value) }
        }),
        this.label
      ]);
    }
  }
}));
jest.mock('theme/components/storyblok/ProductReviews.vue', () => ({ name: 'StoryblokProductReviews', props: ['item'], render: h => h('div') }));
jest.mock('theme/components/molecules/m-zoom-gallery.vue', () => ({ name: 'MZoomGallery', props: ['images'], render: h => h('div') }));

function setup (timestamp = '2026-12-14T12:00Z') {
  jest.useFakeTimers({ now: Date.parse(timestamp) });
  const dispatch = jest.fn().mockResolvedValue({});
  const push = jest.fn();
  const store: { dispatch: typeof dispatch, getters: Record<string, any> } = {
    dispatch, getters: { prices: { 43: { regular: 190, special: 140 } }, currency: { symbol: '$' }, rate: 1 }
  };
  (useStore as jest.Mock).mockReturnValue(store);
  (useRouter as jest.Mock).mockReturnValue({ push });
  const options = ['child-name-1', 'child-name-2', 'child-name-3', 'child-name-4', 'child-name-5', 'recipient-name',
    'recipient-email', 'sender-name', 'message', 'delivery-date', 'timezone', 'delivery-mode', 'destination'];
  const product = Vue.observable({
    id: 43, sku: 'budsieDigitalGiftVoucher', custom_options: options.map((key, index) => ({
      sku: `gift-voucher-${key}`, option_id: 50 + index, title: 'Renamed',
      values: (key === 'destination' ? ['gb', 'au', 'other', 'us'] : ['scheduled', 'now']).map((sku, i) => ({
        sku: `gift-voucher-${sku}`, option_type_id: 95 + i, price: [63, 45, 28, 36][i]
      }))
    }))
  });
  const stock = Vue.observable({ isLoaded: true, isLoading: false, isInStock: true, manageQuantity: true, max: 5 });
  const wrapper = mount(Gift, {
    propsData: { product, stock }, attachTo: document.body,
    mocks: { $t: (key: string, values = {}) => key.replace(/\{(\w+)\}/g, (_, name) => values[name]) }
  });
  const vm = wrapper.vm as any;
  const form = vm.form;
  async function complete () {
    Object.assign(form, { children: ['Mia', 'Leo', 'A', 'B', 'C'], sender: 'Jo', recipient: 'Sam', email: 'sam@example.com', zone: 'America/New_York' });
    await Vue.nextTick();
  }
  const submitted = () => dispatch.mock.calls.filter(([action]) => action === 'cart/addItem').map(([, payload]) => payload.productToAdd);
  return { wrapper, vm, form, product, stock, store, dispatch, push, complete, submitted };
}

const dropdown = (wrapper, label: string) => wrapper.findAllComponents({ name: 'MMultiselect' }).wrappers
  .find(field => field.props('labelledBy') === label);

async function choose (wrapper, label: string, name: string) {
  const option = dropdown(wrapper, label).findAll('.multiselect__option').wrappers.find(item => item.text() === name);
  await option.trigger('click');
}

async function typeZone (wrapper, text: string) {
  const search = dropdown(wrapper, 'gift-zone-label').find('.multiselect__input');
  await search.trigger('focus');
  await search.setValue(text);
  await search.trigger('focusout');
  return search;
}

beforeEach(() => { HTMLElement.prototype.scrollIntoView = jest.fn(); });
afterEach(() => { jest.useRealTimers(); document.body.innerHTML = ''; });

it('shows both offers and the drawing-based reviews on the landing page', async () => {
  const { wrapper: form, product, store } = setup();
  const giftBudsie = Vue.observable({ turnaround_time: 15 });
  store.getters['product/getProductBySkuDictionary'] = {
    budsieDigitalGiftVoucher: product, giftVoucherBudsie_bundle: giftBudsie
  };
  const landing = mount(Landing, {
    stubs: { RouterLink: { name: 'RouterLink', props: ['to'], template: '<a><slot /></a>' } },
    mocks: { $t: (key, values = {}) => key.replace(/\{(\w+)\}/g, (_, name) => values[name]) }
  });
  expect(landing.findAll('.offer')).toHaveLength(2);
  for (const offer of landing.findAll('.offer').wrappers) {
    expect(offer.find('.amount strong').text()).toBe('$176.00');
    expect(offer.find('.amount').text()).toContain('total for US delivery');
    expect(offer.find('.base-price').text()).toContain('$140.00');
    expect(offer.text()).toContain('shipping and applicable sales tax on the finished Budsie');
    expect(offer.text()).toContain('the recipient pays nothing');
    expect(offer.text()).toContain('included at no extra cost');
  }
  const us = product.custom_options.find(option => option.sku === 'gift-voucher-destination').values.find(value => value.sku === 'gift-voucher-us');
  us.price = 20;
  await Vue.nextTick();
  expect(landing.findAll('.amount strong').wrappers.map(element => element.text())).toEqual(['$160.00', '$160.00']);
  expect(form.find('.coverage-price').text()).toContain('$4.05');
  expect(form.find('.summary').text()).toContain('$160.00');
  expect(landing.findAllComponents({ name: 'StoryblokProductReviews' }).wrappers.map(widget => widget.props('item'))).toEqual([
    { widget: 'product_detail_rating', product_id: '11' }, { widget: 'product_reviews', product_id: '11' }
  ]);
  expect(landing.findAllComponents({ name: 'RouterLink' }).wrappers.map(link => link.props('to'))).toEqual([
    { name: 'virtual-product', params: { parentSku: 'budsieDigitalGiftVoucher' } },
    { name: 'virtual-product', params: { parentSku: 'budsieDigitalGiftVoucher' } }
  ]);
  expect(landing.find('#how-it-works').exists()).toBe(true);
  expect(landing.find('#reviews').exists()).toBe(true);
  expect(landing.findAll('.story section')).toHaveLength(4);
  expect(form.find('.preview video').attributes('src')).toBe(landing.find('.story video').attributes('src'));
  expect(landing.findAll('.story .base-image').wrappers.every(image => image.classes().includes('-with-placeholder'))).toBe(true);
  const images = landing.findComponent({ name: 'MZoomGallery' }).props('images') as any[];
  expect(images.map(image => image.big.split('/').pop())).toEqual(['hug.jpg', 'creator.png', 'reveal.png', 'workshop.png', 'artist.png']);
  const arrival = landing.findAll('.questions .m-expandable-section').wrappers.find(section => section.find('button').text() === 'When will the Budsie arrive?');
  await arrival.find('button').trigger('click');
  expect(arrival.find('button').attributes('aria-expanded')).toBe('true');
  expect(arrival.find('p').text()).toContain('about 3 weeks');
  expect(arrival.find('p').text()).toContain('shipping');
  giftBudsie.turnaround_time = 0;
  await Vue.nextTick();
  expect(arrival.find('p').text()).toContain('once a parent or guardian approves');
  expect(arrival.find('p').text()).not.toContain('weeks');
  expect(landing.findAll('form')).toHaveLength(0);
  landing.destroy();
  form.destroy();
});

it('serves the gift video through the asset CDN and preserves unrelated video URLs', () => {
  const player = mount(GiftVideo, { mocks: { $t: key => key } });
  expect(player.find('video').attributes('src')).toMatch(/^https:\/\/[^/]+\/f\/240095\/x\/aaabe90ca8\/.*\.mp4$/);
  expect(player.html()).not.toContain('a.storyblok.com');
  const external = 'https://example.org/preview.mp4';
  const other = mount(GiftVideo, { propsData: { src: external }, mocks: { $t: key => key } });
  expect(other.find('video').attributes('src')).toBe(external);
});

it('opens the story in a new tab without replacing the form', () => {
  const { wrapper } = setup();
  const link = wrapper.find('.story-link a');
  expect(link.attributes('href')).toBe('/design-a-budsie-gift/#how-it-works');
  expect(link.attributes('target')).toBe('_blank');
  expect(link.attributes('rel')).toBe('noopener');
  expect(link.text()).toBe('See how it works ↗');
  expect(link.attributes('aria-label')).toBe('See how it works (opens in a new tab)');
  expect(wrapper.find('input[name="gift-child-1"]').exists()).toBe(true);
  expect(wrapper.find('.preview .reveal').attributes('type')).toBe('button');
  wrapper.destroy();
});

it('replaces the wrapped gift with the invitation while personalized and restores it when cleared', async () => {
  const { wrapper, form } = setup();
  expect(wrapper.find('.preview .reveal').exists()).toBe(true);
  form.children.splice(0, 1, 'Mia');
  await Vue.nextTick();
  expect(wrapper.find('.preview .letter').text()).toContain('Mia');
  expect(wrapper.find('.preview .reveal').exists()).toBe(false);
  form.children.splice(0, 1, '');
  await Vue.nextTick();
  expect(wrapper.find('.preview .reveal').exists()).toBe(true);
  wrapper.destroy();
});

it('reserves space for every illustration before it loads', async () => {
  const { wrapper, complete } = setup();
  await complete();
  const images = wrapper.findAll('.base-image');
  expect(images).toHaveLength(wrapper.findAll('img').length);
  expect(images.length).toBeGreaterThan(0);
  for (const image of images.wrappers) {
    expect(image.classes()).toContain('-with-placeholder');
  }
  wrapper.destroy();
});

it('allocates conversion rounding to coverage and leaves the converted total intact', async () => {
  const { wrapper, store, form } = setup();
  store.getters.rate = 0.904;
  store.getters.currency.symbol = '€';
  form.destination = 'gb';
  await Vue.nextTick();
  expect(wrapper.find('.unit-price').text()).toContain('€126.56');
  expect(wrapper.find('.shipping-price').text()).toContain('€25.27');
  expect(wrapper.find('.coverage-price').text()).toContain('€31.68');
  expect(wrapper.find('.sticky b').text()).toBe('€183.51');
  wrapper.destroy();
});

it('uses one catalog total across all actions, limits names and keeps the preview free of prices', async () => {
  const { wrapper, form, complete } = setup();
  const expectTotal = (amount: string) => {
    expect(wrapper.find('.fields').text()).not.toContain(amount);
    for (const selector of ['.summary', '.sticky']) {
      expect(wrapper.find(selector).text()).toContain(amount);
    }
  };
  await complete();
  for (const [destination, total] of Object.entries({ us: '176', gb: '203', au: '185', other: '168' })) {
    form.destination = destination;
    await Vue.nextTick();
    expectTotal(`$${total}.00`);
    expect(wrapper.find('.unit-price').text()).toContain('$140.00');
    expect(wrapper.find('.shipping-price').text()).toContain(destination === 'us' ? '$15.95' : '$27.95');
    expect(wrapper.find('.coverage-price').text()).toContain(({ us: '$20.05', gb: '$35.05', au: '$17.05', other: '$0.05' })[destination]);
    expect(wrapper.find('.coverage-price').text().includes('Tax coverage')).toBe(destination !== 'other');
    expect(wrapper.find('.summary').text().includes('sales tax on the finished Budsie')).toBe(destination !== 'other');
    expect(wrapper.find('.fields').text().includes('VAT')).toBe(destination !== 'us');
    expect(wrapper.find('.summary').text().includes('VAT')).toBe(destination !== 'us');
  }
  form.quantity = 5;
  await Vue.nextTick();
  expect(wrapper.findAll('.pair .sf-input')).toHaveLength(8);
  form.quantity = 2;
  form.destination = 'gb';
  form.message = 'One\nTwo';
  await Vue.nextTick();
  expect(wrapper.findAll('input[type=email]')).toHaveLength(1);
  expect(wrapper.find('.preview').text()).toContain('Mia & Leo');
  expect(wrapper.find('.preview').text()).not.toContain('$');
  expect(wrapper.find('.message').element.textContent).toBe('One\nTwo');
  expect(wrapper.find('.instructions').text()).toContain('Sam');
  expectTotal('$406.00');
  expect(wrapper.find('.unit-price').text()).toContain('$280.00');
  expect(wrapper.find('.shipping-price').text()).toContain('$55.90');
  expect(wrapper.find('.coverage-price').text()).toContain('$70.10');
  form.message = '';
  await Vue.nextTick();
  expect(wrapper.find('.message').exists()).toBe(false);
  wrapper.destroy();
});

it('validates names, email, message and stock before opening the cart only on success', async () => {
  const { wrapper, form, stock, vm, complete, submitted, push, dispatch } = setup();
  await complete();
  form.quantity = 2;
  form.children.splice(1, 1, '   ');
  form.email = 'invalid';
  form.message = 'x'.repeat(241);
  await Vue.nextTick();
  await vm.submit();
  expect(wrapper.findAll('[aria-invalid=true]')).toHaveLength(3);
  expect(document.activeElement).toBe(wrapper.find('#gift-child-2').element);
  await complete();
  form.message = '🎁'.repeat(240);
  stock.max = 1;
  await Vue.nextTick();
  await vm.submit();
  expect(submitted()).toHaveLength(0);
  stock.max = 5;
  dispatch.mockImplementation(action => Promise.resolve(action === 'cart/addItem' ? { clientNotifications: [{ type: 'error' }] } : {}));
  await vm.submit();
  expect(push).not.toHaveBeenCalled();
  dispatch.mockResolvedValue({});
  await vm.submit();
  expect(push).toHaveBeenCalledWith({ name: 'detailed-cart' });
  wrapper.destroy();
});

it('keeps the form busy until the added gift is included in the cart total', async () => {
  const { wrapper, vm, complete, dispatch, submitted, push } = setup();
  await complete();
  const refreshing = Promise.withResolvers<void>();
  const totals = Promise.withResolvers<void>();
  dispatch.mockImplementation(action => {
    if (action === 'cart/waitForIdle' && submitted().length) {
      refreshing.resolve();
      return totals.promise;
    }
    return Promise.resolve({});
  });
  const submission = vm.submit();
  await Promise.race([refreshing.promise, submission]);
  expect(push).not.toHaveBeenCalled();
  expect(vm.disabled).toBe(true);
  totals.resolve();
  await submission;
  expect(submitted()).toHaveLength(1);
  expect(push).toHaveBeenCalledWith({ name: 'detailed-cart' });
  wrapper.destroy();
});

it('schedules both choices as distinct gifts and drops extra names after reducing quantity', async () => {
  const { wrapper, vm, form, complete, submitted } = setup();
  await complete();
  form.quantity = 2;
  form.destination = 'gb';
  await Vue.nextTick();
  await vm.submit();
  Object.assign(form, { quantity: 1, recipient: 'Jess', delivery: 'date', date: '2027-01-02', zone: 'Europe/Paris', destination: 'other' });
  await Vue.nextTick();
  await vm.submit();
  const [first, second] = submitted();
  expect(first.qty).toBe(2);
  expect(first.product_option.extension_attributes.custom_options).toEqual(expect.arrayContaining([
    { option_id: 59, option_value: '2026-12-25' }, { option_id: 60, option_value: 'America/New_York' },
    { option_id: 61, option_value: '95' }, { option_id: 62, option_value: '95' }
  ]));
  expect(second.qty).toBe(1);
  expect(second.product_option.extension_attributes.custom_options.map(value => value.option_value)).toEqual([
    'Mia', 'Jess', 'sam@example.com', 'Jo', '2027-01-02', 'Europe/Paris', '95', '97'
  ]);
  expect(productsEquals(first, second)).toBe(false);
  expect(getCartItemGiftDetails(first)).toMatchObject({ childNames: ['Mia', 'Leo'], recipientName: 'Sam', coverage: { countryCode: 'GB' }, delivery: { kind: 'christmas' } });
  expect(getCartItemGiftDetails(second)).toMatchObject({ childNames: ['Mia'], recipientName: 'Jess', coverage: { countryCode: 'OTHER' }, delivery: { kind: 'scheduled' } });
  const saved = {
    ...second,
    product_option: { extension_attributes: { custom_options: [
      { option_id: 50, option_value: 'Jess' }, { option_id: 61, option_value: '96' }, { option_id: 62, option_value: '97' }
    ] } }
  };
  expect(getCartItemGiftDetails(saved).delivery).toEqual({ kind: 'immediate' });
  wrapper.destroy();
});

it('keeps totals live through a mistyped year and submits the corrected date and destination', async () => {
  const { wrapper, vm, form, complete, submitted } = setup();
  await complete();
  form.delivery = 'date';
  form.date = '2026-12-30';
  await Vue.nextTick();
  expect(wrapper.find('.instructions').text()).toContain('Dec 30, 2026');
  form.date = '20266-12-30';
  await Vue.nextTick();
  await choose(wrapper, 'gift-country-label', 'United Kingdom');
  expect(wrapper.find('.sticky').text()).toContain('$203.00');
  expect(wrapper.find('.instructions').text()).toBe('');
  await vm.submit();
  expect(submitted()).toHaveLength(0);
  expect(wrapper.find('input[type=date]').attributes('aria-invalid')).toBe('true');
  form.date = '2027-01-02';
  await Vue.nextTick();
  expect(wrapper.find('.instructions').text()).toContain('Jan 2, 2027');
  await vm.submit();
  expect(getCartItemGiftDetails(submitted()[0])).toMatchObject({ coverage: { countryCode: 'GB' }, delivery: { date: '2027-01-02' } });
  wrapper.destroy();
});

it('focuses the time zone for numeric offsets and accepts UTC after correction', async () => {
  const { wrapper, vm, form, complete, submitted } = setup();
  await complete();
  form.delivery = 'date';
  form.date = '2027-01-02';
  for (const offset of ['+05:30', '-04:00']) {
    const zone = await typeZone(wrapper, offset);
    expect(wrapper.find('.instructions').text()).toBe('');
    await vm.submit();
    expect(zone.attributes('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(zone.element);
    expect(submitted()).toHaveLength(0);
  }
  await typeZone(wrapper, 'utc');
  await choose(wrapper, 'gift-zone-label', 'UTC');
  await vm.submit();
  expect(getCartItemGiftDetails(submitted()[0]).delivery.timezone).toBe('UTC');
  wrapper.destroy();
});

it('uses a typed time zone alias for local dates, Christmas cutoff and saved delivery', async () => {
  const { wrapper, vm, form, complete, submitted } = setup('2026-12-25T01:30Z');
  await complete();
  await typeZone(wrapper, 'Asia/Kolkata');
  expect(form.zone).toBe('Asia/Kolkata');
  expect(vm.christmas).toBe(false);
  expect(form.delivery).toBe('date');
  form.date = '2026-12-26';
  const zone = await typeZone(wrapper, 'Asia/Unknown');
  await vm.submit();
  expect(submitted()).toHaveLength(0);
  expect(zone.attributes('aria-invalid')).toBe('true');
  form.zone = 'Asia/Kolkata';
  await Vue.nextTick();
  expect(wrapper.find('input[type=date]').attributes('min')).toBe('2026-12-26');
  await vm.submit();
  expect(['Asia/Calcutta', 'Asia/Kolkata']).toContain(getCartItemGiftDetails(submitted()[0]).delivery.timezone);
  wrapper.destroy();
});

it('defaults to Christmas in the browser zone and blocks even a future day before Christmas', async () => {
  const { wrapper, vm, form, complete, submitted } = setup();
  expect(form.zone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  expect(form.delivery).toBe('christmas');
  expect(wrapper.text()).not.toContain('Right after checkout');
  expect(wrapper.find('.subtitle').text()).toContain('Christmas morning');
  expect(wrapper.find('.instructions').text()).toContain('December 25');
  expect(wrapper.find('.instructions').text()).toContain('7:00 AM');
  expect(wrapper.find('.schedule').text()).toContain('7:00 AM');
  await complete();
  form.delivery = 'date';
  form.date = '2026-12-24';
  await Vue.nextTick();
  expect(wrapper.find('input[type=date]').attributes('min')).toBe('2026-12-25');
  expect(wrapper.find('.subtitle').text()).not.toContain('Christmas');
  expect(wrapper.find('.instructions').text()).toBe('');
  await vm.submit();
  expect(submitted()).toHaveLength(0);
  expect(wrapper.find('.schedule [role=alert]').text()).toContain('Dec 25, 2026');
  wrapper.destroy();
});

it('starts with an empty required date after Christmas and uses the recipient’s next 7am', async () => {
  const { wrapper, vm, form, complete, submitted } = setup('2026-12-26T11:59Z');
  await complete();
  expect(form.delivery).toBe('date');
  const date = wrapper.find('input[type=date]');
  expect(date.attributes('min')).toBe('2026-12-26');
  expect(form.date).toBe('');
  await vm.submit();
  expect(submitted()).toHaveLength(0);
  await date.setValue('2026-12-26');
  expect(wrapper.find('.instructions').text()).toContain('Dec 26, 2026');
  expect(wrapper.find('.instructions').text()).toContain('7:00 AM in their time zone');
  jest.setSystemTime(new Date('2026-12-26T12:00Z'));
  await vm.submit();
  expect(submitted()).toHaveLength(0);
  expect(date.attributes('min')).toBe('2026-12-27');
  expect(date.attributes('aria-invalid')).toBe('true');
  expect(wrapper.find('.schedule [role=alert]').text()).toContain('Dec 27, 2026 or a later date');
  expect(wrapper.find('.instructions').text()).toBe('');
  form.zone = 'America/Los_Angeles';
  await Vue.nextTick();
  await vm.submit();
  expect(getCartItemGiftDetails(submitted()[0]).delivery.date).toBe('2026-12-26');
  wrapper.destroy();
});

it.each(['zone change', 'submission'])('clears an expired Christmas preset on %s without restoring a hidden date', async trigger => {
  const { wrapper, vm, form, complete, submitted } = setup('2026-12-25T11:59Z');
  await complete();
  form.delivery = 'date';
  form.date = '2027-01-02';
  await Vue.nextTick();
  form.delivery = 'christmas';
  await Vue.nextTick();
  expect(vm.christmas).toBe(true);
  if (trigger === 'zone change') {
    form.zone = 'Europe/Paris';
    await Vue.nextTick();
    expect(wrapper.find('input[type=date]').attributes('aria-invalid')).toBe('true');
  } else {
    jest.setSystemTime(new Date('2026-12-25T12:00Z'));
  }
  await vm.submit();
  expect(wrapper.find('[value=christmas]').exists()).toBe(false);
  expect(form.delivery).toBe('date');
  expect(form.date).toBe('');
  expect(document.activeElement).toBe(wrapper.find('input[type=date]').element);
  expect(wrapper.find('.schedule [role=alert]').text()).toContain('Dec 26, 2026 or a later date');
  expect(wrapper.find('.subtitle').text()).not.toContain('Christmas');
  expect(wrapper.find('.instructions').text()).toBe('');
  expect(wrapper.text()).not.toContain('A Christmas morning surprise!');
  expect(submitted()).toHaveLength(0);
  wrapper.destroy();
});
