import ServerError from 'src/modules/shared/types/server-error';
import { createLocalVue, mount } from '@vue/test-utils';
import Vue from 'vue';
import VueI18n from 'vue-i18n';
import { extend } from 'vee-validate';
import { required, email } from 'vee-validate/dist/rules';
import { createRenderer } from 'vue-server-renderer';
import GiftABudsie from './GiftABudsie.vue';
import routes from 'theme/router';

const mockPush = jest.fn().mockResolvedValue(undefined);
const mockDispatch = jest.fn().mockResolvedValue({});
const mockEvents: Record<string, Function> = {};
const mockProduct = (id: number, sku: string, regular: number, special: number | null = null) => ({
  id,
  sku,
  regular_price: regular,
  price_incl_tax: special ?? regular,
  special_price: special
});
const mockValues = (skus: string[]) => [
  {
    optionData: {
      values: skus.map(sku => ({
        sku,
        name: sku,
        description: '<p>description</p>',
        thumbnailUrl: '/image.png',
        price: 89
      }))
    }
  }
];
const mockProducts: any = {
  CustomBudsie1_bundle: {
    ...mockProduct(1, 'CustomBudsie1_bundle', 169, 139),
    customizations: mockValues(['faux_furs', 'sneak_peek'])
  },
  CustomSelfie_bundle: {
    ...mockProduct(2, 'CustomSelfie_bundle', 159.95, 129.95),
    customizations: mockValues(['sneak_peek', 'recordable_voice'])
  },
  faux_furs: mockProduct(3, 'faux_furs', 15),
  sneak_peek: mockProduct(4, 'sneak_peek', 69),
  recordable_voice: mockProduct(5, 'recordable_voice', 17),
  am_gift_card: {
    id: 740,
    sku: 'am_gift_card',
    am_open_amount_max: 10,
    gift_card_images_data: [
      {
        id: 4,
        title: 'Card',
        image_path: '/card.png',
        width: 580,
        height: 259,
        elements: [{ name: 'balance', pos_x: 10, pos_y: 20, width: 100, height: 50 }]
      }
    ]
  }
};
const mockGetters: any = Vue.observable({
  'product/getProductBySkuDictionary': mockProducts,
  'currency/getActiveCurrency': { symbol: '$' },
  'currency/getCurrencyExchangeRate': 1,
  'user/isLoggedIn': false,
  'persistedCustomerData/firstName': '',
  'persistedCustomerData/lastName': ''
});
const mockSettings = {
  deliveryTime: '07:00',
  timezones: [
    { value: 'Asia/Kolkata', label: 'India time' },
    { value: 'America/New_York', label: 'Eastern time' }
  ]
};
const mockStore = { getters: mockGetters, dispatch: mockDispatch };
Vue.use(VueI18n);
Vue.component('RouterLink', { props: ['to'], render (h) { return h('a', { attrs: { href: this.to } }, this.$slots.default); } });
const mockMessages = Object.fromEntries(require('csv-parse/sync').parse(
  require('fs').readFileSync(require('path').join(__dirname, '../resource/i18n/en-US.csv'), 'utf8'),
  { skip_empty_lines: true }
));
const mockI18n = new VueI18n({ locale: 'en-US', messages: { 'en-US': mockMessages } });

jest.mock('@storefront-ui/vue', () => {
  const components = {
    SfHeading: {
      name: 'SfHeading',
      props: ['title', 'level'],
      render (h: any) {
        return h('div', [h(`h${this.level}`, { class: 'sf-heading__title' }, this.title)]);
      }
    },
    SfPrice: {
      name: 'SfPrice',
      props: ['regular', 'special'],
      template: '<div><del v-if="special">{{ regular }}</del>{{ special || regular }}</div>'
    },
    SfButton: {
      name: 'SfButton',
      props: ['disabled'],
      template: `<button :disabled="disabled" @click="$emit('click', $event)">
        <slot />
      </button>`
    },
    SfInput: {
      name: 'SfInput',
      props: ['value', 'name', 'valid', 'errorMessage', 'required'],
      template: `<div>
      <input
        :id="name"
        :name="name"
        :value="value"
        :required="required"
        :aria-invalid="!valid"
        @input="$emit('input', $event.target.value)"
      >
      <span v-if="!valid">{{ errorMessage }}</span>
    </div>`
    },
    SfSelect: {
      name: 'SfSelect',
      model: { prop: 'selected', event: 'change' },
      props: ['selected', 'valid', 'errorMessage', 'labelId', 'label', 'shouldLockScrollOnOpen'],
      provide () {
        return { select: this };
      },
      render (h: any) {
        const options = this.$slots.default || [];
        const selected = options.find(option => option.componentOptions?.propsData?.value === this.selected);
        return h('div', [
          h(
            'div',
            {
              attrs: { role: 'combobox', 'aria-labelledby': this.labelId, 'aria-invalid': this.valid === false }
            },
            selected?.componentOptions?.children
          ),
          h('div', { class: 'sf-select__label' }, this.label),
          ...options,
          !this.valid ? h('span', this.errorMessage) : null
        ]);
      }
    },
    SfRadio: {
      name: 'SfRadio',
      model: { prop: 'selected', event: 'input' },
      props: ['selected', 'value', 'name'],
      template: `<label :class="{ 'sf-radio--is-active': selected === value }">
      <input
        type="radio"
        :name="name"
        :value="value"
        :checked="selected === value"
        @input="$emit('input', value)"
      >
      <slot name="label" />
    </label>`
    },
    SfCheckbox: {
      name: 'SfCheckbox',
      model: { prop: 'selected', event: 'change' },
      props: ['selected', 'name'],
      template: `<label>
      <input
        type="checkbox"
        :name="name"
        :checked="selected"
        @change="$emit('change', $event.target.checked)"
      >
      <slot name="label" />
    </label>`
    }
  };
  for (const component of Object.values(components)) {
    if ('template' in component) {
      Object.assign(component, require('vue-template-compiler').compileToFunctions(component.template));
      delete component.template;
    }
  }
  return components;
});
jest.mock('@storefront-ui/vue/src/utilities/mobile-observer', () => ({
  mapMobileObserver: () => ({ isMobile: () => false }),
  unMapMobileObserver: jest.fn()
}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { warn: () => jest.fn() } }));

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => mockStore,
  useRouter: () => ({ push: mockPush }),
  useI18n: () => ({
    t: (key: string, vars: any = {}) => mockI18n.t(key, vars)
  })
}));
jest.mock('vee-validate/dist/rules', () => ({
  required: { computesRequired: true, validate: (value: string) => ({ valid: !!value, required: true }) },
  email: { validate: (value: string) => /.+@.+\..+/.test(value) }
}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: {
    $on: (name: string, fn: Function) => {
      mockEvents[name] = fn;
    },
    $off: (name: string) => {
      delete mockEvents[name];
    }
  }
}));
jest.mock('@vue-storefront/core/helpers', () => ({
  getThumbnailPath: (path: string) => path,
  PriceHelper: {
    formatPrice: (value: number, symbol: string) => require('@vue-storefront/core/filters/price').price(value, {
      i18n: { defaultLocale: 'en-US', currencySign: '$', currencyDecimal: '', currencyGroup: '', fractionDigits: 2, priceFormat: '{sign}{amount}' }
    }, symbol)
  }
}));
jest.mock('@vue-storefront/core/helpers/price', () => ({
  getProductDefaultPrice: (p: any) => ({ regular: p.regular_price, special: p.special_price }),
  formatPrice: (n: number, symbol: string) => `${symbol}${n.toFixed(2)}`
}));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: (s: string) => s }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: (route: any) => route }));
jest.mock('src/modules/currency', () => ({
  GET_ACTIVE_CURRENCY: 'currency/getActiveCurrency',
  GET_CURRENCY_EXCHANGE_RATE: 'currency/getCurrencyExchangeRate'
}));
jest.mock('src/modules/persisted-customer-data', () => ({
  PERSISTED_CUSTOMER_FIRST_NAME: 'persistedCustomerData/firstName',
  PERSISTED_CUSTOMER_LAST_NAME: 'persistedCustomerData/lastName'
}));
jest.mock('src/modules/shared', () => ({
  emitPageRenderedEvent: jest.fn(),
  useMobileObserver: () => ({ isMobile: require('vue').computed(() => false) })
}));
jest.mock('src/modules/vsf-storyblok-module', () =>
  jest.requireActual('src/modules/vsf-storyblok-module/composables/use-storyblok-readiness-tracker')
);
jest.mock('theme/components/molecules/m-block-story.vue', () => ({
  name: 'MBlockStory',
  props: ['storySlug'],
  render (h: any) {
    return h('div', { attrs: { 'data-story': this.storySlug } });
  }
}));
jest.mock('theme/helpers/use-product-form-layout', () => ({ LayoutType: {} }));

Vue.component('SfSelectOption', {
  name: 'SfSelectOption',
  inject: ['select'],
  props: { value: { type: String, default: '' } },
  ...require('vue-template-compiler').compileToFunctions(`<div role="option" :aria-selected="select.selected === value"
    @click="select.$emit('change', value)"><slot /></div>`)
});

extend('required', { ...required, message: 'The {_field_} field is required' });
extend('email', { ...email, message: 'Please, provide the correct email address' });
HTMLElement.prototype.scrollIntoView = jest.fn();

(global as any).ResizeObserver = class {
  public observe () {}
  public disconnect () {}
};

function selectField (wrapper: ReturnType<typeof mount>, name: string) {
  return wrapper.findAllComponents({ name: 'SfSelect' }).wrappers.find(field => field.attributes('name') === name);
}

async function selectValue (wrapper: ReturnType<typeof mount>, name: string, value: string) {
  const field = selectField(wrapper, name);
  const option = field
    ?.findAllComponents({ name: 'SfSelectOption' })
    .wrappers.find(option => option.props('value') === value);
  await option?.trigger('click');
  await Vue.nextTick();
}

async function chooseRadio (wrapper: ReturnType<typeof mount>, name: string, value: string) {
  const radio = wrapper
    .findAllComponents({ name: 'SfRadio' })
    .wrappers.find(field => field.props('name') === name && field.props('value') === value);
  radio?.vm.$emit('input', value);
  await Vue.nextTick();
}

async function renderPage () {
  const wrapper = mount(GiftABudsie, {
    i18n: mockI18n,
    stubs: { RouterLink: { props: ['to'], render (h) { return h('a', { attrs: { href: this.to } }, this.$slots.default); } } },
    mocks: { $t: (key: string, vars: any = {}) => mockI18n.t(key, vars) }
  });
  await Vue.nextTick();
  await Vue.nextTick();
  return wrapper;
}

describe('Gift a Budsie page', () => {
  beforeEach(() => {
    const makeEntry = (prices: number[]) => ({
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0,
        prices: Object.fromEntries(prices.map((price, index) => [index + 1, price])) }
    });
    Vue.set(mockGetters, 'giftCard/shippingAndTaxRates', {
      'simpleBudsie:US': makeEntry([1595, 2290, 2985, 3580, 4175]),
      'simpleSelfie:US': makeEntry([695, 895, 1595, 1795, 1895]),
      'simpleBudsie:CA': makeEntry([2795, 3490, 6090, 6685, 7280]),
      'simpleSelfie:CA': makeEntry([1595, 1992, 2795, 2895, 3090])
    });
    mockGetters['backend-settings/getSettingByCompositeKey'] = (key: string) =>
      key === 'giftCard' ? mockSettings : undefined;
    mockDispatch.mockReset().mockResolvedValue({});
    mockPush.mockClear();
    mockGetters['currency/getCurrencyExchangeRate'] = 1;
    mockGetters['currency/getActiveCurrency'] = { symbol: '$' };
    mockGetters['user/isLoggedIn'] = false;
    mockGetters['persistedCustomerData/firstName'] = '';
    mockGetters['persistedCustomerData/lastName'] = '';
    mockGetters['product/getProductBySkuDictionary'] = mockProducts;
  });

  it('renders every country without missing-translation warnings using the real CSV and vue-i18n', async () => {
    const warn = jest.spyOn(console, 'warn');
    const wrapper = await renderPage();
    try {
      for (const option of (wrapper.vm as any).countryOptions) {
        await selectValue(wrapper, 'constructor-country', option.code);
      }
      await wrapper.find('[data-next]').trigger('click');
      expect(warn.mock.calls.filter(call => String(call[0]).includes('[vue-i18n]'))).toEqual([]);
    } finally {
      wrapper.destroy();
      warn.mockRestore();
    }
  });

  it('serves the constructor at the gift cards route', async () => {
    const route = routes.find(item => item.name === 'gift-cards');
    expect(route).toMatchObject({ path: '/giftcards/', component: expect.any(Function) });
    expect((await route.component()).default).toBe(GiftABudsie);
    expect(routes.find(item => item.path === '/gift-a-budsie/')).toBeUndefined();
  });

  it('places the step-one preview after the gift heading for products and amounts', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderPage();
    const check = () => {
      const summary = wrapper.find('.constructor-summary');
      const children = Array.from(summary.element.children);
      expect(children[0].classList.contains('_question')).toBe(true);
      expect(children[1].classList.contains('constructor-preview')).toBe(true);
      expect(children[2].classList.contains('_card')).toBe(true);
      expect(summary.find('._gift-image').exists()).toBe(false);
      expect(summary.text()).not.toMatch(/Card Preview|What they’ll see in their email|Updates as you choose/);
      expect(wrapper.findAll('.constructor-preview')).toHaveLength(1);
      expect(wrapper.find('._layout > ._preview').exists()).toBe(false);
    };
    check();
    await chooseRadio(wrapper, 'plush', 'commission');
    check();
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    check();
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._layout > ._preview .constructor-preview-panel').exists()).toBe(true);
    expect(wrapper.findAll('.constructor-preview-panel')).toHaveLength(1);
    wrapper.destroy();
  });

  it('restores the preview when changing from an unavailable product to an available product', async () => {
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'plush', 'commission');
    expect(wrapper.find('._error[role=alert]').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary').exists()).toBe(false);
    expect(wrapper.find('.constructor-preview').exists()).toBe(false);
    await chooseRadio(wrapper, 'plush', 'budsie');
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
    wrapper.destroy();
  });

  it('lets an amount bypass unavailable product rates and omits builder choices', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    Vue.set(mockGetters, 'giftCard/shippingAndTaxRates', {});
    const wrapper = await renderPage();
    expect(wrapper.find('._error[role=alert]').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary').exists()).toBe(false);
    expect(wrapper.find('.constructor-preview').exists()).toBe(false);
    const buttons = wrapper.findAll('.constructor-selection ._amounts button');
    expect(buttons.wrappers.map(button => button.text())).toEqual(['$50', '$100', '$150', 'Other amount']);
    await buttons.at(3).trigger('click');
    expect(wrapper.find('.constructor-selection [role=alert]').exists()).toBe(true);
    await wrapper.find('#constructor-custom-amount').setValue('117');
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary ._gift-tag').text()).toContain('Gift card');
    expect(wrapper.find('.constructor-summary ._gift-tag').text().match(/\$117\.00/g)).toHaveLength(1);
    expect(wrapper.find('.constructor-summary').text()).toContain('$117.00');
    expect(wrapper.find('.constructor-selection ._quantity').exists()).toBe(false);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_amount_custom).toBe(117);
    expect(add[1].productToAdd.product_option.extension_attributes).not.toHaveProperty('budsies_gift_card_builder_choices');
    wrapper.destroy();
  });

  it('validates whole custom dollars against the inclusive indexed limits', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    const wrapper = await renderPage();
    await wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    const amount = wrapper.find('#constructor-custom-amount');
    for (const value of ['', '4', '5.5', '2101']) {
      await amount.setValue(value);
      expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
      expect(wrapper.find('.constructor-summary .constructor-preview').text()).toContain('—');
      expect(wrapper.find('.constructor-selection [role=alert]').exists()).toBe(true);
      expect((wrapper.vm as any).canContinue).toBe(false);
    }
    for (const value of ['5', '117', '2100']) {
      await amount.setValue(value);
      expect(wrapper.find('.constructor-summary .constructor-preview').text()).toContain(`$${Number(value).toLocaleString('en-US')}.00`);
      expect(wrapper.find('.constructor-selection [role=alert]').exists()).toBe(false);
      expect((wrapper.vm as any).amount).toBe(Number(value) * 100);
      expect((wrapper.vm as any).canContinue).toBe(true);
    }
    wrapper.destroy();
  });

  it.each([undefined, [25, 500]])('keeps fixed quick picks regardless of indexed presets %j', async presets => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, am_gift_card_prices: presets }
    };
    const wrapper = await renderPage();
    expect(wrapper.findAll('.constructor-selection ._amounts button').wrappers.map(button => button.text()))
      .toEqual(['$50', '$100', '$150', 'Other amount']);
    wrapper.destroy();
  });

  it.each([{ status: 'loading' }, { status: 'failed' }, {
    status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: null } }
  }])('keeps an amount usable when product rates are %j', async entry => {
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleBudsie:US', entry);
    const wrapper = await renderPage();
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    expect((wrapper.vm as any).canContinue).toBe(true);
    expect(wrapper.find('.constructor-summary').text()).toContain('$100.00');
    expect(wrapper.find('.constructor-summary > ._card').text().match(/\$100\.00/g)).toHaveLength(1);
    expect(wrapper.find('.constructor-summary ._gift-tag small').text()).toBe('Gift card');
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/shipping|tax|upgrade|rounding/i);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary ._title').text()).toBe('Gift card');
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('$100.00');
    expect(wrapper.find('.constructor-mini-summary').text()).not.toMatch(/shipping|tax|upgrade|rounding/i);
    wrapper.destroy();
  });

  it('restores plush configuration after selecting an amount or commission', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299),
      am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:CA', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderPage();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
    expect(wrapper.find('.constructor-summary').text()).toContain('$50.00');
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/shipping|upgrades|rounding/i);
    await chooseRadio(wrapper, 'plush', 'commission');
    expect(wrapper.find('.constructor-upgrades').exists()).toBe(false);
    expect(wrapper.find('.constructor-summary').text()).toContain('Specialty Commission');
    await chooseRadio(wrapper, 'plush', 'budsie');
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('value')).toBe(2);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(true);
    expect(selectField(wrapper, 'constructor-country')?.props('selected')).toBe('CA');
    wrapper.destroy();
  });

  it('clears the visible product radio for amounts and restores the saved configuration', async () => {
    const wrapper = await renderPage();
    const radios = () => wrapper.findAll('.constructor-selection input[name="plush"]');
    const checked = () => radios().wrappers.filter(radio => (radio.element as HTMLInputElement).checked);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(checked().map(radio => (radio.element as HTMLInputElement).value)).toEqual(['budsie']);
    for (let index = 0; index < 4; index++) {
      await wrapper.findAll('.constructor-selection ._amounts button').at(index).trigger('click');
      expect(checked()).toHaveLength(0);
      expect(wrapper.findAll('.constructor-selection ._plush-option.sf-radio--is-active')).toHaveLength(0);
      expect(wrapper.find('.constructor-selection ._plushes').classes()).toContain('-amount-selected');
    }
    await radios().at(0).trigger('input');
    expect(checked().map(radio => (radio.element as HTMLInputElement).value)).toEqual(['budsie']);
    expect(wrapper.find('.constructor-selection ._plushes').classes()).not.toContain('-amount-selected');
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('value')).toBe(2);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(true);
    expect(selectField(wrapper, 'constructor-country')?.props('selected')).toBe('CA');
    for (const index of [1, 2]) {
      await radios().at(index).trigger('input');
      expect(checked()).toHaveLength(1);
      await wrapper.findAll('.constructor-selection ._amounts button').at(2).trigger('click');
      expect(checked()).toHaveLength(0);
      expect(wrapper.findAll('.constructor-selection ._plush-option.sf-radio--is-active')).toHaveLength(0);
    }
    wrapper.destroy();
  });

  it('submits commission with its bundle SKU and no upgrades', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderPage();
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'plush', 'commission');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes).toMatchObject({
      am_giftcard_options: { am_giftcard_amount: 0, am_giftcard_amount_custom: 320 },
      budsies_gift_card_builder_choices: { product_sku: 'specialtyCommission_bundle', quantity: 1, upgrade_codes: [], shipping_country: 'US' }
    });
    wrapper.destroy();
  });

  it('submits a quick pick as a custom amount without remembered product choices', async () => {
    const wrapper = await renderPage();
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.findAll('.constructor-selection ._amounts button').at(2).trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    const attributes = add[1].productToAdd.product_option.extension_attributes;
    expect(attributes.am_giftcard_options).toMatchObject({ am_giftcard_amount: 0, am_giftcard_amount_custom: 150 });
    expect(attributes).not.toHaveProperty('budsies_gift_card_builder_choices');
    wrapper.destroy();
  });

  it('uses the buyer email when email-to-me is enabled and retains the recipient address', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('recipient@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('.constructor-fields input[type=checkbox]').setChecked();
    expect(wrapper.find('#constructor-email').exists()).toBe(false);
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_recipient_email).toBe('buyer@example.com');
    await wrapper.find('.constructor-fields input[type=checkbox]').setChecked(false);
    expect((wrapper.find('#constructor-email').element as HTMLInputElement).value).toBe('recipient@example.com');
    wrapper.destroy();
  });

  it('does not validate the inactive email field', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('not-an-email');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('.constructor-fields input[type=checkbox]').setChecked();
    await wrapper.find('#constructor-buyer-email').setValue('buyer@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    wrapper.destroy();
  });

  it('submits the chosen delivery date and clears scheduling when switched to now', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await chooseRadio(wrapper, 'delivery', 'date');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('input[type=date]').setValue('2099-01-02');
    expect(wrapper.text()).toContain('Arrives Friday, January 2 at alex@example.com');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const options = () => mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem').map(call =>
      call[1].productToAdd.product_option.extension_attributes.am_giftcard_options);
    expect(options()[0]).toMatchObject({ is_date_delivery: 1, am_giftcard_date_delivery: '2099-01-02', am_giftcard_date_delivery_timezone: 'America/New_York' });
    await chooseRadio(wrapper, 'delivery', 'now');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(options()[1]).not.toHaveProperty('am_giftcard_date_delivery');
    expect(options()[1]).not.toHaveProperty('am_giftcard_date_delivery_timezone');
    expect(options()[1]).not.toHaveProperty('is_date_delivery');
    wrapper.destroy();
  });

  it('blocks a missing or past delivery date', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await chooseRadio(wrapper, 'delivery', 'date');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('input[type=date]').setValue('2020-01-01');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.find('.constructor-delivery [role=alert]').text()).toContain('Choose a valid date');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await selectValue(wrapper, 'constructor-timezone', 'Asia/Kolkata');
    expect(wrapper.find('.constructor-delivery [role=alert]').exists()).toBe(false);
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.find('.constructor-delivery [role=alert]').text()).toContain('Choose a valid date');
    await wrapper.find('input[type=date]').setValue('2099-01-02');
    expect(wrapper.find('.constructor-delivery [role=alert]').exists()).toBe(false);
    wrapper.destroy();
  });

  it('shares mobile actions and scrolls to the first invalid field', async () => {
    const wrapper = await renderPage();
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await wrapper.find('._mobile-bar button').trigger('click');
    expect((wrapper.vm as any).step).toBe(2);
    await wrapper.find('._mobile-bar button').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(scroll).toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('._preview-link').trigger('click');
    expect((wrapper.vm as any).step).toBe(2);
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('scrolls from mobile Next to an invalid amount or unavailable rates', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    const wrapper = await renderPage();
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(scroll).toHaveBeenCalled();
    expect((wrapper.vm as any).step).toBe(1);
    await chooseRadio(wrapper, 'plush', 'budsie');
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleBudsie:US', { status: 'failed' });
    await Vue.nextTick();
    scroll.mockClear();
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(scroll).toHaveBeenCalled();
    expect((wrapper.vm as any).step).toBe(1);
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('shows the kit only on step one and preserves the form through the top back link', async () => {
    const wrapper = await renderPage();
    expect(wrapper.find('._kit a').attributes('href')).toBe('/gift-box/');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._kit').exists()).toBe(false);
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await chooseRadio(wrapper, 'delivery', 'date');
    await wrapper.find('._heading button').trigger('click');
    expect(wrapper.find('._kit').exists()).toBe(true);
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect((wrapper.find('input[name=delivery][value=date]').element as HTMLInputElement).checked).toBe(true);
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('$100.00');
    wrapper.destroy();
  });

  it('updates preview placeholders across both steps without submitting placeholder text', async () => {
    const design = { ...mockProducts.am_gift_card.gift_card_images_data[0],
      elements: ['to', 'message', 'from', 'balance'].map(name => ({ name, pos_x: 0, pos_y: 0, width: 100, height: 50 })) };
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, gift_card_images_data: [design] }
    };
    const wrapper = await renderPage();
    const preview = () => wrapper.find('.constructor-preview').text();
    expect(preview()).toContain('Recipient name');
    expect(preview()).toContain('Your message');
    expect(preview()).toContain('Sender name');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    expect(preview()).toContain('Alex');
    expect(preview()).toContain('Sam');
    await wrapper.find('#constructor-message').setValue('Hello');
    expect(preview()).toContain('Hello');
    await wrapper.find('#constructor-message').setValue('');
    expect(preview()).toContain('Your message');
    await wrapper.find('._heading button').trigger('click');
    expect(preview()).toContain('Alex');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
    expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_message).toBe('');
    wrapper.destroy();
  });

  it('prevents duplicate adds from the two submit actions while pending', async () => {
    let finish: (value: any) => void = () => {};
    mockDispatch.mockImplementation((name: string) => name === 'cart/addItem'
      ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({}));
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')).toHaveLength(1);
    finish({});
    await new Promise(resolve => setTimeout(resolve, 0));
    wrapper.destroy();
  });

  it('only offers Christmas before the final configured zone reaches delivery time', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-25T11:59:59Z'));
    const before = await renderPage();
    expect(before.find('input[name=delivery][value=christmas]').exists()).toBe(true);
    before.destroy();
    jest.setSystemTime(new Date('2026-12-25T12:00:00Z'));
    const after = await renderPage();
    expect(after.find('input[name=delivery][value=christmas]').exists()).toBe(false);
    expect(after.find('input[name=delivery][value=date]').exists()).toBe(true);
    after.destroy();
    jest.useRealTimers();
  });

  it('blocks a stale Christmas selection instead of sending a past year', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2026-12-24T12:00:00Z'));
    const wrapper = await renderPage();
    try {
      await wrapper.find('[data-next]').trigger('click');
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await chooseRadio(wrapper, 'delivery', 'christmas');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      jest.setSystemTime(new Date('2027-10-25T12:00:00Z'));
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      await Vue.nextTick();
      expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
      expect(wrapper.find('.constructor-delivery [role=alert]').text()).toContain('Christmas delivery is no longer available');
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });

  it('uses the open Christmas window year for both the label and payload', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2026-12-24T12:00:00Z'));
    const wrapper = await renderPage();
    try {
      await wrapper.find('[data-next]').trigger('click');
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await chooseRadio(wrapper, 'delivery', 'christmas');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      expect(wrapper.find('.constructor-delivery').text()).toContain('Friday, December 25');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
      expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_date_delivery).toBe('2026-12-25');
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });

  it('keeps date delivery available outside the Christmas window', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout'] }).setSystemTime(new Date('2027-01-02T12:00:00Z'));
    const wrapper = await renderPage();
    try {
      await wrapper.find('[data-next]').trigger('click');
      expect(wrapper.find('input[name=delivery][value=christmas]').exists()).toBe(false);
      expect((wrapper.find('input[name=delivery][value=now]').element as HTMLInputElement).checked).toBe(true);
      await chooseRadio(wrapper, 'delivery', 'date');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      await wrapper.find('input[type=date]').setValue('2027-12-25');
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      const add = mockDispatch.mock.calls.find(call => call[0] === 'cart/addItem');
      expect(add[1].productToAdd.product_option.extension_attributes.am_giftcard_options.am_giftcard_date_delivery).toBe('2027-12-25');
    } finally {
      wrapper.destroy();
      jest.useRealTimers();
    }
  });

  it('distinguishes loading, failed, unavailable and available shipping and tax rates', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleBudsie:US'];
    Vue.set(entries, 'simpleBudsie:US', { status: 'loading' });
    const wrapper = await renderPage();
    const summary = () => wrapper.find('.constructor-summary');
    expect(summary().text()).toContain('—');
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().find('._note').exists()).toBe(false);
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBe('true');
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, 'simpleBudsie:US', { status: 'failed' });
    await Vue.nextTick();
    expect(summary().text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    expect(summary().findAll('button')).toHaveLength(1);
    expect(wrapper.find('._error').exists()).toBe(false);
    Vue.set(entries, 'simpleBudsie:US', { status: 'loaded', rates: { ...loaded.rates, prices: { ...loaded.rates.prices, 1: null } } });
    await Vue.nextTick();
    expect(summary().text()).toContain("Sorry, we currently don't ship to United States.");
    expect(summary().find('.constructor-preview').text()).toContain('—');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(summary().text()).toContain('$305.00');
    expect(summary().find('.constructor-preview').text()).toContain('$305.00');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(3);
    wrapper.destroy();
  });

  it('converts the USD value and rows normally while preserving the USD preview', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleSelfie:US'];
    Vue.set(entries, 'simpleSelfie:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'plush', 'selfie');
    const amounts = wrapper.find('.constructor-summary').findAll('._row ._price').wrappers.map(price => price.text());
    expect(amounts).toEqual(['€137.56€111.76', '€19.81', '€1.73', '€133.30']);
    expect(wrapper.find('._shipping').text()).toContain('€19.81');
    expect(wrapper.text()).not.toContain('balance covers');
    expect((wrapper.vm as any).amount).toBe(15500);
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(3);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('€133.30');
    expect(wrapper.find('[data-submit]').text()).toContain('€133.30');
    expect(wrapper.find('.constructor-preview').text()).toContain('$155.00');
    wrapper.destroy();
  });

  it('converts each USD row and the final rounded balance independently', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.8502;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleBudsie:US'];
    Vue.set(entries, 'simpleBudsie:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 10, shippingTaxRate: 0 } });
    const wrapper = await renderPage();
    const rows = wrapper.find('.constructor-summary').findAll('._row ._price').wrappers.map(price => price.text());
    expect(rows).toEqual(['€143.68€118.18', '€25.38', '€0.98', '€144.53']);
    expect((wrapper.vm as any).amount).toBe(17000);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).toContain('€146.20');
    wrapper.destroy();
  });

  it('keeps the combined shipping line but hides zero rounding', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleBudsie:US'];
    Vue.set(entries, 'simpleBudsie:US', { status: 'loaded', rates: { ...loaded.rates, prices: { ...loaded.rates.prices, 1: 1600 } } });
    const wrapper = await renderPage();
    const summary = wrapper.find('.constructor-summary');
    expect(summary.text()).toContain('Shipping & taxes');
    expect(summary.text()).toContain('$16.00');
    expect(summary.text()).not.toContain('Rounded up to the nearest $5');
    expect(summary.text()).toContain('$155.00');
    wrapper.destroy();
  });

  it('converts the aggregate of cent-precise upgrades', async () => {
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      faux_furs: mockProduct(3, 'faux_furs', 15.01),
      sneak_peek: mockProduct(4, 'sneak_peek', 69.01)
    };
    const wrapper = await renderPage();
    expect(wrapper.findComponent({ name: 'ConstructorUpgrades' }).text()).toContain('+ €72.26');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    const rows = wrapper.find('.constructor-summary').findAll('._row ._price').wrappers.map(price => price.text());
    expect(rows).toEqual(['€290.68€239.08', '€144.51', '€19.69', '€0.91', '€404.20']);
    wrapper.destroy();
  });

  it('converts USD row totals independently and accepts normal one-cent display gaps', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleSelfie:US'];
    Vue.set(entries, 'simpleSelfie:US', { status: 'loaded', rates: { ...loaded.rates, goodsTaxRate: 11.75, shippingTaxRate: 11.75 } });
    mockGetters['currency/getCurrencyExchangeRate'] = 0.861;
    mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'plush', 'selfie');
    const rows = () => wrapper.find('.constructor-summary').findAll('._row');
    expect(rows().wrappers.map(row => row.find('._price').text())).toEqual(['€137.72€111.89', '€19.84', '€1.73', '€133.45']);
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86134;
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(rows().at(0).find('._price').text()).toBe('€275.54€223.86');
    expect(rows().at(0).find('._row-label').text()).toContain('€111.93 each');
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    for (let count = 0; count < 3; count++) await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(rows().at(0).find('._price').text()).toBe('€687.79€558.79');
    mockGetters['currency/getCurrencyExchangeRate'] = 0.861234567891;
    await Vue.nextTick();
    expect(rows().at(0).find('._price').text()).toBe('€688.77€559.59');
    wrapper.destroy();
  });

  it('only dispatches on country changes and ignores old-country responses', async () => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    Vue.set(entries, 'simpleBudsie:CA', { status: 'failed' });
    const wrapper = await renderPage();
    const calls = () => mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates');
    expect(calls()).toHaveLength(3);
    expect(calls().map(call => call[1].sku)).toEqual(['simpleBudsie', 'simpleSelfie', 'specialtyCommission']);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'plush', 'selfie');
    mockGetters['currency/getCurrencyExchangeRate'] = 0.86;
    await Vue.nextTick();
    expect(calls()).toHaveLength(3);
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(calls()).toHaveLength(6);
    await chooseRadio(wrapper, 'plush', 'budsie');
    expect(wrapper.text()).toContain("Shipping rates couldn't be loaded. Please try again.");
    await selectValue(wrapper, 'constructor-country', 'US');
    expect(calls()).toHaveLength(9);
    Vue.set(entries, 'simpleBudsie:CA', { status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 99900, 2: 99900 } } });
    await Vue.nextTick();
    expect(wrapper.find('.constructor-summary').text()).not.toContain('999');
    Vue.set(entries, 'simpleBudsie:CA', { status: 'failed' });
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(calls()).toHaveLength(12);
    expect(calls()[9][1]).toEqual({ sku: 'simpleBudsie', countryId: 'CA' });
    wrapper.destroy();
  });

  it('takes the page title and description from the gift card product, as the old page did', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, meta_title: 'Budsies Gift Cards', meta_description: 'Give a Budsie' }
    };
    const wrapper = await renderPage();
    const metaInfo = (wrapper.vm.$options as any).metaInfo.call(wrapper.vm);
    expect(metaInfo.title).toBe('Budsies Gift Cards');
    expect(metaInfo.meta).toEqual([{ vmid: 'description', name: 'description', content: 'Give a Budsie' }]);
    wrapper.destroy();
  });

  it('keeps block-root prices and all constructor divs outside phrasing containers', async () => {
    const wrapper = await renderPage();
    try {
      const assertValidContainers = () => {
        expect(wrapper.findAllComponents({ name: 'SfPrice' }).length).toBeGreaterThan(0);
        for (const block of wrapper.findAll('div').wrappers) {
          expect(block.element.parentElement?.closest('p, span, strong, small, em, b, i')).toBeNull();
        }
      };
      assertValidContainers();
      await wrapper.find('input[name=constructor-upgrades]').setChecked();
      assertValidContainers();
      await wrapper.find('[data-next]').trigger('click');
      assertValidContainers();
    } finally {
      wrapper.destroy();
    }
  });

  it('server-renders the default constructor after asyncData loads the catalog', async () => {
    const previousEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    const error = jest.spyOn(console, 'error');
    const warn = jest.spyOn(console, 'warn');
    const globalComponents = (Vue as any).options.components;
    const stubOption = globalComponents.SfSelectOption;
    const componentCache = new Map();
    const loadControl = (filename: string) => {
      if (componentCache.has(filename)) {
        return componentCache.get(filename);
      }
      const source = require('fs').readFileSync(filename, 'utf8');
      const compiler = require('vue-template-compiler');
      const descriptor = compiler.parseComponent(source);
      const code = require('@babel/core').transformSync(descriptor.script.content, {
        babelrc: false,
        configFile: false,
        plugins: ['@babel/plugin-transform-modules-commonjs']
      }).code;
      const exports = {} as any;
      const loadDependency = (name: string) => {
        if (name.endsWith('.vue')) {
          if (name.endsWith('SfIcon.vue')) {
            return { default: { render: (h: any) => h('div') }, __esModule: true };
          }
          return { default: loadControl(require('path').resolve(require('path').dirname(filename), name)),
            __esModule: true };
        }
        if (name.endsWith('/directives')) {
          return {};
        }
        if (name === 'body-scroll-lock') {
          return { disableBodyScroll: jest.fn(), enableBodyScroll: jest.fn(), clearAllBodyScrollLocks: jest.fn() };
        }
        if (name === '@storefront-ui/shared/icons/icons') {
          return { icons: {} };
        }
        if (name.endsWith('/mobile-observer')) {
          return require('@storefront-ui/vue/src/utilities/mobile-observer');
        }
        return require(name);
      };
      new Function('require', 'exports', code)(loadDependency, exports);
      const component = { ...exports.default, ...compiler.compileToFunctions(descriptor.template.content) };
      const compiledServer = compiler.ssrCompile(descriptor.template.content);
      component.ssrRender = new Function(compiledServer.render);
      componentCache.set(filename, component);
      return component;
    };
    const realComponents = {
      SfSelect: loadControl(require.resolve('@storefront-ui/vue/src/components/molecules/SfSelect/SfSelect.vue')),
      SfRadio: loadControl(require.resolve('@storefront-ui/vue/src/components/molecules/SfRadio/SfRadio.vue')),
      ...Object.fromEntries(['SfInput', 'SfHeading', 'SfCheckbox', 'SfPrice', 'SfButton'].map(name => [
        name, loadControl(require.resolve(`@storefront-ui/vue/src/components/atoms/${name}/${name}.vue`))
      ]))
    };
    const restoredComponents: (() => void)[] = [];
    const visited = new Set();
    const useRealControls = (component: any) => {
      const options = component.options || component;
      if (visited.has(options)) {
        return;
      }
      visited.add(options);
      const sourceFile = options.name === 'GiftABudsie'
        ? require('path').join(__dirname, 'GiftABudsie.vue')
        : require('path').join(__dirname, '../components/gift-card-constructor', `${options.name}.vue`);
      if (require('fs').existsSync(sourceFile)) {
        const compiler = require('vue-template-compiler');
        const source = compiler.parseComponent(require('fs').readFileSync(sourceFile, 'utf8'));
        const compiled = compiler.ssrCompile(source.template.content);
        const original = options.ssrRender;
        options.ssrRender = new Function(compiled.render);
        restoredComponents.push(() => { options.ssrRender = original; });
      }
      for (const [name, child] of Object.entries(options.components || {})) {
        if (realComponents[name]) {
          options.components[name] = realComponents[name];
          restoredComponents.push(() => { options.components[name] = child; });
        } else {
          useRealControls(child);
        }
      }
    };
    useRealControls(GiftABudsie);
    const previous = (Vue.prototype as any).$t;
    (Vue.prototype as any).$t = (key: string) => key;
    mockGetters['backend-settings/getSettingByCompositeKey'] = (key: string) =>
      key === 'giftCard' ? mockSettings : undefined;
    mockGetters['product/getProductBySkuDictionary'] = {};
    mockGetters['giftCard/shippingAndTaxRates'] = {};
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    mockDispatch.mockImplementation(async (name: string) => {
      if (name === 'product/findProducts') {
        mockGetters['product/getProductBySkuDictionary'] = mockProducts;
      }
    });
    try {
      await ((GiftABudsie as any).options || GiftABudsie).asyncData({ store: mockStore });
      const html = await createRenderer().renderToString(new Vue({ i18n: mockI18n, render: h => h(GiftABudsie) }));
      expect(html).toContain('constructor-country');
      expect(html).toContain('Budsie');
      expect(html).toContain('Selfie');
      expect(html).toContain('—');
      expect(html).not.toContain('$155');
      expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(0);
      const serverPage = document.createElement('div');
      serverPage.innerHTML = html;
      const serverZone = serverPage.querySelector('[name=constructor-timezone]');
      expect(serverZone).toBeNull();
      expect(serverPage.querySelectorAll('input[name=delivery]')).toHaveLength(2);
      const serverRoot = serverPage.firstElementChild as HTMLElement;
      const serverPreview = serverRoot.querySelector('.constructor-summary ._viewport') as HTMLElement;
      expect(serverPreview.getAttribute('style')).toContain('aspect-ratio:580 / 259');
      expect(serverPreview.getAttribute('style')).not.toContain('height:259px');
      expect(serverPreview.querySelector('._fluid-background')).not.toBeNull();
      expect((serverPreview.querySelector('._canvas') as HTMLElement).style.visibility).toBe('hidden');
      expect(serverRoot.querySelector('[data-next]')?.getAttribute('aria-disabled')).toBe('true');
      expect(serverRoot.querySelector('._note')).toBeNull();
      expect(serverRoot.getAttribute('data-server-rendered')).toBe('true');
      const client = new Vue({ i18n: mockI18n, render: h => h(GiftABudsie) });
      try {
        client.$mount(serverRoot, true);
        await Vue.nextTick();
        expect(client.$el).toBe(serverRoot);
        expect(serverPage.firstElementChild).toBe(serverRoot);
        expect(serverRoot.querySelectorAll('input[name=delivery]')).toHaveLength(3);
        const messages = [...error.mock.calls, ...warn.mock.calls].map(call => call.map(String).join(' '));
        expect(messages.filter(message =>
          /hydrat|server-rendered|Mismatching childNodes|innerHTML|^Parent:/i.test(message)
        )).toEqual([]);
      } finally {
        client.$destroy();
      }
      const localVue = createLocalVue();
      localVue.mixin({
        beforeMount () {
          if (this.$options.name === 'GiftABudsie') {
            expect((this as any).timezone).toBe('');
          }
        }
      });
      const wrapper = mount(GiftABudsie, { localVue, i18n: mockI18n, mocks: { $t: (key: string) => key } });
      expect(selectField(wrapper, 'constructor-timezone')).toBeUndefined();
      wrapper.destroy();
      expect(html).not.toContain('Sam Example');
    } finally {
      error.mockRestore();
      warn.mockRestore();
      process.env.NODE_ENV = previousEnvironment;
      restoredComponents.forEach(restore => restore());
      globalComponents.SfSelectOption = stubOption;
      (Vue.prototype as any).$t = previous;
    }
  });

  it('uses the settings labels and configured hour, and retains the zone when toggling delivery', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('input[name="delivery"][value="now"]').element as HTMLInputElement).checked).toBe(true);
    expect(selectField(wrapper, 'constructor-timezone')).toBeUndefined();
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(
      selectField(wrapper, 'constructor-timezone')
        ?.findAllComponents({ name: 'SfSelectOption' })
        .wrappers
        .map(option => [option.props('value'), option.text()])
    ).toEqual(mockSettings.timezones.map(zone => [zone.value, zone.label]));
    expect(wrapper.text()).toContain('Friday, December 25 at 7:00 AM');
    expect(wrapper.text()).toContain('We’ll email it to them first thing, their time.');
    expect(wrapper.text()).toContain('Arrives in minutes');
    expect(wrapper.text()).toContain('We’ll email it right away as a printable PDF.');
    expect(wrapper.text()).toContain("We'll send a purchase confirmation to your order email.");
    expect((wrapper.find('input[name="delivery"][value="christmas"]').element as HTMLInputElement).checked).toBe(true);
    await selectValue(wrapper, 'constructor-timezone', 'Asia/Kolkata');
    await chooseRadio(wrapper, 'delivery', 'now');
    expect(!!selectField(wrapper, 'constructor-timezone')).toBe(false);
    await chooseRadio(wrapper, 'delivery', 'christmas');
    expect(selectField(wrapper, 'constructor-timezone')?.props('selected')).toBe('Asia/Kolkata');
    wrapper.destroy();
  });

  it('leaves an unmatched browser zone empty and requires a zone only for Christmas Morning', async () => {
    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      ...mockSettings,
      timezones: mockSettings.timezones.filter(zone => zone.value !== browserZone)
    });
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    const zone = selectField(wrapper, 'constructor-timezone');
    expect(zone?.props('selected')).toBe('');
    expect(zone?.props('label')).toBe('Select their time zone');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(zone?.find('[role=combobox]').attributes('aria-invalid')).toBe('true');
    expect(zone?.text()).toContain('The Recipient time zone field is required');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await chooseRadio(wrapper, 'delivery', 'now');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('cart/addItem', expect.anything());
    wrapper.destroy();
  });

  it('omits unsupported browser zones without blocking rates or session initialization', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => ({
      deliveryTime: '07:00', timezones: [
        { value: 'Unsupported/Browser', label: 'Unsupported' },
        { value: 'America/New_York', label: 'Eastern time' }
      ]
    });
    const wrapper = await renderPage();
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(3);
    expect((wrapper.vm as any).constructorTimezoneOptions).toEqual([{ value: 'America/New_York', label: 'Eastern time' }]);
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Sam');
    expect(mockEvents['user-after-logout']).toBeDefined();
    wrapper.destroy();
  });

  it.each([undefined, { deliveryTime: '07:00', timezones: [] }, { deliveryTime: '27:00', timezones: mockSettings.timezones },
    { deliveryTime: '07:00', timezones: [{ value: 'Unsupported/Browser', label: 'Unsupported' }] }])(
    'offers only immediate delivery without zones (%j)',
    async setting => {
      mockGetters['backend-settings/getSettingByCompositeKey'] = () => setting;
      const wrapper = await renderPage();
      await wrapper.find('[data-next]').trigger('click');
      expect(wrapper.findAll('input[name="delivery"]')).toHaveLength(1);
      expect((wrapper.find('input[name="delivery"]').element as HTMLInputElement).checked).toBe(true);
      expect(wrapper.text()).not.toContain('Christmas Morning');
      expect(!!selectField(wrapper, 'constructor-timezone')).toBe(false);
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      const options = mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')[0][1].productToAdd
        .product_option.extension_attributes.am_giftcard_options;
      expect(options).not.toHaveProperty('is_date_delivery');
      expect(options).not.toHaveProperty('am_giftcard_date_delivery');
      expect(options).not.toHaveProperty('am_giftcard_date_delivery_timezone');
      wrapper.destroy();
    }
  );

  it('updates the valuation, retains choices between steps and sends them as builder choices', async () => {
    const wrapper = await renderPage();
    expect(wrapper.find('[data-story="gift_a_budsie_page_top"]').exists()).toBe(true);
    expect(wrapper.find('[data-story="gift_a_budsie_page_bottom"]').exists()).toBe(true);
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('max')).toBe(5);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(false);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(wrapper.text()).toContain('$470.00');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(wrapper.text()).not.toContain('Covers two Budsies');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect(wrapper.find('input[name="sender_email"]').exists()).toBe(false);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await chooseRadio(wrapper, 'delivery', 'christmas');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const extensionAttributes = mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')[0][1].productToAdd
      .product_option.extension_attributes;
    expect(extensionAttributes.budsies_gift_card_builder_choices).toEqual({
      product_sku: 'CustomBudsie1_bundle',
      quantity: 2,
      upgrade_codes: ['faux_furs', 'sneak_peek'],
      shipping_country: 'US'
    });
    expect(extensionAttributes.am_giftcard_options).not.toHaveProperty('am_giftcard_covers');
    wrapper.destroy();
  });

  it('shows aggregate upgrades and every summary amount in cents', async () => {
    const wrapper = await renderPage();
    const upgradesSwitch = () => wrapper.find('.constructor-upgrades ._switch-label');
    const amounts = () => wrapper.find('.constructor-summary').findAll('._row ._price').wrappers.map(price => price.text());
    expect(upgradesSwitch().text()).toContain('Add both upgrades');
    expect(upgradesSwitch().text()).toContain('+ $84');
    expect(upgradesSwitch().text()).not.toContain('each');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(upgradesSwitch().text()).toContain('+ $84.00 each');
    expect(amounts()).toEqual(['$338.00$278.00', '$22.90', '$4.10', '$305.00']);
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(amounts()).toEqual(['$338.00$278.00', '$168.00', '$22.90', '$1.10', '$470.00']);
    for (let count = 0; count < 5; count++) {
      await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    }
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('value')).toBe(5);
    expect(wrapper.find('.constructor-selection').text()).not.toMatch(/limit|maximum/i);
    wrapper.destroy();
  });

  it('itemizes single and multiple gifts without a generated coverage sentence', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      CustomBudsie1_bundle: { ...mockProducts.CustomBudsie1_bundle, image: '/budsie.png' }
    };
    const wrapper = await renderPage();
    const summary = () => wrapper.find('.constructor-summary');
    const gift = () => summary().find('._gift');
    const row = (index: number) => summary().findAll('._row').at(index);
    expect(summary().text()).toContain('Your Gift');
    expect(wrapper.find('._heading').text()).toContain('Step 1');
    expect(wrapper.find('._heading').text()).toContain('Build Your Gift');
    expect(gift().find('img').exists()).toBe(false);
    expect(gift().text()).toContain('Budsie gift card');
    expect(gift().find('._price.-large').text()).toBe('$155.00');
    expect(summary().text()).not.toContain('1 ×');
    expect(summary().text()).not.toContain('each');
    expect(row(0).find('._row-label').text()).toBe('Budsie');
    expect(summary().find('del').text()).toBe('$169.00');
    expect(row(0).find('._price').text()).toBe('$169.00$139.00');
    expect(row(1).find('._row-label').text()).toContain('Shipping & taxes');
    expect(row(1).find('._row-label small').text()).toBe('To the United States');
    expect(row(1).find('._price').text()).toBe('$15.95');
    expect(row(2).find('._price').text()).toBe('$0.05');
    expect(row(3).classes()).toContain('-total');
    expect(row(3).find('._row-label').text()).toBe('Gift Card Value');
    expect(row(3).find('._price.-large').text()).toBe('$155.00');
    expect(summary().findAll('._row')).toHaveLength(4);
    expect(summary().find('._next').text()).toBe('Next: Personalize');
    expect(wrapper.text()).not.toContain('balance covers');
    expect(wrapper.find('._shipping').text()).toContain('Shipping & taxes for 1 to the United States');
    expect(wrapper.find('._shipping').text()).not.toContain('plushies');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    expect(summary().text()).toContain('Popular upgrades');
    expect(summary().text()).not.toContain('1 ×');
    expect(wrapper.text()).not.toContain('balance covers');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    expect(gift().text()).toContain('Gift card for 2 Budsies');
    expect(gift().find('._price.-large').text()).toBe('$470.00');
    const rows = () => summary().findAll('._row').wrappers.map(item => [
      item.find('._row-label').text().replace(/\s+/g, ' '),
      item.find('._price').text()
    ]);
    expect(rows()).toEqual([
      ['2 × Budsie $139.00 each', '$338.00$278.00'],
      ['Popular upgrades', '$168.00'],
      ['Shipping & taxes 2 plushies, to the United States', '$22.90'],
      ['Rounded up to the nearest $5', '$1.10'],
      ['Gift Card Value', '$470.00']
    ]);
    expect(summary().find('del').text()).toBe('$338.00');
    expect(wrapper.text()).not.toContain('balance covers');
    expect(wrapper.find('._shipping').text()).toContain('Shipping & taxes for 2 to the United States');
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(wrapper.find('._shipping').text()).toContain('Shipping & taxes for 2 to Canada');
    await wrapper.find('input[name=constructor-upgrades]').setChecked(false);
    expect(summary().text()).not.toContain('faux_furs');
    expect(wrapper.text()).not.toContain('balance covers');
    await wrapper.find('.a-custom-product-quantity .-down').trigger('click');
    expect(wrapper.find('._shipping').text()).toContain('Shipping & taxes for 1 to Canada');
    expect(wrapper.find('._shipping').text()).not.toContain('plushies');
    await chooseRadio(wrapper, 'plush', 'selfie');
    expect(wrapper.text()).not.toContain('balance covers');
    await chooseRadio(wrapper, 'plush', 'commission');
    expect(wrapper.text()).not.toContain('balance covers');
    await chooseRadio(wrapper, 'plush', 'budsie');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Step 2');
    expect(wrapper.text()).not.toContain('balance covers');
    wrapper.destroy();
  });

  it('updates summaries, placeholders and preview labels while retaining choices', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._heading').text()).toContain('Step 2');
    expect(wrapper.find('._heading').text()).toContain('Personalize & Send');
    const mini = () => wrapper.find('.constructor-mini-summary');
    const placeholder = () => wrapper.find('#constructor-message').attributes('placeholder');
    expect(mini().text()).toContain('Budsie gift card');
    expect(mini().text()).toContain('No upgrades');
    expect(mini().text()).toContain('United States');
    expect(mini().text()).toContain('$155');
    expect(placeholder()).toBe(
      'Merry Christmas! Pick your favorite drawing and Budsies will turn it into a plush just for you.'
    );
    expect(wrapper.find('._preview-label').text()).toContain('What they’ll see in their email');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    expect(wrapper.find('._preview-label').text()).toContain('Sends now to alex@example.com');
    await chooseRadio(wrapper, 'delivery', 'now');
    expect(wrapper.find('._preview-label').text()).toContain('Sends now to alex@example.com');
    await wrapper.find('#constructor-email').setValue('emma@example.com');
    expect(wrapper.find('._preview-label').text()).toContain('Sends now to emma@example.com');
    await wrapper.find('#constructor-email').setValue('');
    expect(wrapper.find('._preview-label').text()).toContain('What they’ll see in their email');
    expect(wrapper.find('button._back').exists()).toBe(false);
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().text()).toContain('Gift card for 2 Budsies');
    expect(mini().text()).toContain('faux_furs, sneak_peek, on each');
    expect(mini().text()).toContain('Canada');
    expect(placeholder()).toBe(
      'Merry Christmas! Pick your favorite drawings and Budsies will turn them into plushies just for you.'
    );
    expect((wrapper.find('input[name=delivery][value=now]').element as HTMLInputElement).checked).toBe(true);
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'plush', 'selfie');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().text()).toContain('Gift card for 2 Selfies');
    expect(placeholder()).toBe(
      'Merry Christmas! Pick your favorite photos and Budsies will turn them into dolls just for you.'
    );
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-down').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect(mini().text()).toContain('Selfie gift card');
    expect(mini().text()).not.toContain('on each');
    expect(placeholder()).toBe(
      'Merry Christmas! Pick a favorite photo and Budsies will turn it into a doll just for you.'
    );
    wrapper.destroy();
  });

  it('uses drawing examples for commission and neutral examples for amounts without losing text', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
    });
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'plush', 'commission');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toContain('favorite drawing');
    await wrapper.find('#constructor-message').setValue('My message');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toContain('favorite drawings');
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('My message');
    await wrapper.find('[data-edit]').trigger('click');
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('#constructor-message').attributes('placeholder')).toBe('A gift for you, with love.');
    expect((wrapper.find('#constructor-message').element as HTMLTextAreaElement).value).toBe('My message');
    wrapper.destroy();
  });

  it('uses the price component for catalog special prices on upgrades and their combined switch', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      faux_furs: mockProduct(3, 'faux_furs', 15, 10)
    };
    const wrapper = await renderPage();
    const switchPrice = wrapper.findComponent({ name: 'ConstructorUpgrades' })
      .find('._switch-label').findComponent({ name: 'ConstructorPrice' });
    expect(switchPrice.find('del').text()).toBe('+ $84.00');
    expect(switchPrice.text()).toBe('+ $84.00+ $79.00');
    const titles = wrapper.findAll('.constructor-upgrades ._upgrade-title').wrappers;
    expect(titles.map(title => title.find('strong').text())).toEqual(['faux_furs', 'sneak_peek']);
    const upgradePrices = titles.map(title => title.findComponent({ name: 'ConstructorPrice' }));
    expect(upgradePrices[0].find('del').text()).toBe('+ $15.00');
    expect(upgradePrices[0].text()).toBe('+ $15.00+ $10.00');
    expect(upgradePrices[1].find('del').exists()).toBe(false);
    expect(upgradePrices[1].text()).toBe('+ $69.00');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    const upgradeRow = wrapper.find('.constructor-summary').findAll('._row').at(1);
    expect(upgradeRow.find('._row-label').text()).toContain('Popular upgrades');
    const upgradeRowPrice = upgradeRow.findComponent({ name: 'ConstructorPrice' });
    expect(upgradeRowPrice.find('del').exists()).toBe(false);
    expect(upgradeRowPrice.text()).toBe('$158.00');
    wrapper.destroy();
  });

  it('adds no page notification when the cart reported a server rejection', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    mockDispatch.mockImplementation((name: string) =>
      name === 'cart/addItem' ? Promise.reject(new ServerError('rejected')) : Promise.resolve({})
    );
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).not.toHaveBeenCalledWith('notification/spawnNotification', expect.anything());
    wrapper.destroy();
  });

  it('stays on the page with the inputs and shows the error when the cart rejects the card locally', async () => {
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    const rejection = { type: 'error', message: 'The product is out of stock and cannot be added to the cart!' };
    mockDispatch.mockImplementation((name: string) =>
      Promise.resolve(name === 'cart/addItem' ? { clientNotifications: [rejection] } : {})
    );
    await wrapper.find('[data-submit]').trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(mockDispatch).toHaveBeenCalledWith('notification/spawnNotification', rejection);
    expect(mockPush).not.toHaveBeenCalled();
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect(wrapper.find('[data-submit]').attributes('disabled')).toBeUndefined();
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
    await wrapper.find('#constructor-recipient').setValue('Alex ');
    await Vue.nextTick();
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex ');
    await wrapper.find('#constructor-recipient').setValue(' Alex Smith ');
    await wrapper.find('#constructor-email').setValue('invalid');
    await wrapper.find('#constructor-sender').setValue('Sam Lee ');
    await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(wrapper.text()).toContain('Please, provide the correct email address');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-message').setValue('x'.repeat(240));
    expect(wrapper.find('#constructor-message').attributes('maxlength')).toBe('240');
    expect(wrapper.text()).toContain('Characters Remaining: 0');
    let finish: (value: any) => void = () => {};
    mockDispatch.mockImplementation((name: string) =>
      name === 'cart/addItem'
        ? new Promise(resolve => {
            finish = resolve;
          })
        : Promise.resolve({})
    );
    await add.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    await add.trigger('click');
    expect(mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem')).toHaveLength(1);
    expect(mockDispatch).toHaveBeenCalledWith(
      'cart/addItem',
      expect.objectContaining({
        productToAdd: expect.objectContaining({
          qty: 1,
          product_option: {
            extension_attributes: {
              am_giftcard_options: expect.objectContaining({
                am_giftcard_amount_custom: 155,
                am_giftcard_recipient_name: 'Alex Smith',
                am_giftcard_sender_name: 'Sam Lee'
              }),
              budsies_gift_card_builder_choices: {
                product_sku: 'CustomBudsie1_bundle',
                quantity: 1,
                upgrade_codes: [],
                shipping_country: 'US'
              }
            }
          }
        })
      })
    );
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
    await chooseRadio(wrapper, 'delivery', 'christmas');
    await selectValue(wrapper, 'constructor-timezone', 'Asia/Kolkata');
    await wrapper.find('[data-edit]').trigger('click');
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.find('[data-next]').trigger('click');
    expect(selectField(wrapper, 'constructor-timezone')?.props('selected')).toBe('Asia/Kolkata');
    wrapper.destroy();
  });

  it('offers every assigned design, including only new templates, for both plushes', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: {
        ...mockProducts.am_gift_card,
        gift_card_images_data: [31, 32].map(id => ({
          id,
          title: `Card ${id}`,
          image_path: '/card.png',
          width: 580,
          height: 387,
          elements: []
        }))
      }
    };
    const wrapper = await renderPage();
    expect(((wrapper.vm as any).designs as any[]).map(design => design.id)).toEqual([31, 32]);
    expect((wrapper.vm as any).designId).toBe(31);
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    await chooseRadio(wrapper, 'design', '32');
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'plush', 'selfie');
    await Vue.nextTick();
    expect(((wrapper.vm as any).designs as any[]).map(design => design.id)).toEqual([31, 32]);
    expect((wrapper.vm as any).designId).toBe(32);
    wrapper.destroy();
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

  it(
    'converts displayed amounts but not the preview or submitted USD amount, ' + 'and retains input after rejection',
    async () => {
      mockGetters['currency/getCurrencyExchangeRate'] = 2;
      mockGetters['currency/getActiveCurrency'] = { symbol: '€' };
      const wrapper = await renderPage();
      expect(wrapper.text()).toContain('€310');
      await wrapper.find('[data-next]').trigger('click');
      expect(wrapper.find('.constructor-preview').text()).toContain('$155.00');
      await wrapper.find('#constructor-recipient').setValue('Alex');
      await wrapper.find('#constructor-email').setValue('alex@example.com');
      await wrapper.find('#constructor-sender').setValue('Sam');
      await selectValue(wrapper, 'constructor-timezone', 'America/New_York');
      mockDispatch.mockImplementation((name: string) =>
        name === 'cart/addItem' ? Promise.reject(new Error('rejected')) : Promise.resolve({})
      );
      await wrapper.find('[data-submit]').trigger('click');
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(mockDispatch).toHaveBeenCalledWith(
        'cart/addItem',
        expect.objectContaining({
          productToAdd: expect.objectContaining({
            product_option: {
              extension_attributes: {
                am_giftcard_options: expect.objectContaining({ am_giftcard_amount_custom: 155 }),
                budsies_gift_card_builder_choices: expect.any(Object)
              }
            }
          })
        })
      );
      expect(mockDispatch).toHaveBeenCalledWith(
        'notification/spawnNotification',
        expect.objectContaining({ type: 'danger' })
      );
      expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
      expect(mockPush).not.toHaveBeenCalled();
      wrapper.destroy();
    }
  );
});
