import Vue from 'vue';
import {
  mockGetters,
  mockProduct,
  mockProducts,
  chooseRadio,
  renderPage,
  resetPageState,
  selectValue
} from './page-fixtures';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';

type Wrapper = Awaited<ReturnType<typeof renderPage>>;

const builderEvents = () => jest.mocked(EventBus.$emit).mock.calls
  .filter(([name]) => String(name).startsWith('gift-card-builder'))
  .map(([name, payload]) => [String(name).replace('gift-card-builder-', ''), payload]);
const choice = (field: string, value: string | number | boolean) => ['choice', { field, value }];
const amountButtons = (wrapper: Wrapper) => wrapper.findAll('.constructor-selection ._amounts button');
const next = (wrapper: Wrapper) => wrapper.find('[data-next]').trigger('click');

describe('Gift card constructor page: builder tracking', () => {
  beforeEach(() => {
    resetPageState();
    jest.mocked(EventBus.$emit).mockClear();
  });

  it('reports nothing for a passive visit and for reselecting the defaults', async () => {
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'plush', 'budsie');
    expect(builderEvents()).toEqual([]);
    wrapper.destroy();
  });

  it('starts once on the first change, then reports each changed choice and ignores reselection', async () => {
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'plush', 'selfie');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await chooseRadio(wrapper, 'plush', 'selfie');
    expect(builderEvents()).toEqual([
      ['start', undefined],
      choice('product', 'selfie'),
      choice('quantity', 2),
      choice('quantity', 3),
      choice('upgrades', true),
      choice('country', 'CA')
    ]);
    wrapper.destroy();
  });

  it('reports state choices without the state identity', async () => {
    const wrapper = await renderPage();
    await selectValue(wrapper, 'constructor-state', '1');
    await selectValue(wrapper, 'constructor-state', '2');
    await selectValue(wrapper, 'constructor-state', 'unknown');
    expect(builderEvents()).toEqual([
      ['start', undefined], choice('state', 'selected'), choice('state', 'selected'), choice('state', 'unknown')
    ]);
    wrapper.destroy();
  });

  it('reports presets, ignores a repeated preset and reports the product again after an amount', async () => {
    const wrapper = await renderPage();
    await amountButtons(wrapper).at(0).trigger('click');
    await amountButtons(wrapper).at(1).trigger('click');
    await amountButtons(wrapper).at(1).trigger('click');
    await chooseRadio(wrapper, 'plush', 'budsie');
    expect(builderEvents()).toEqual([
      ['start', undefined], choice('amount', 'preset'), choice('amount', 'preset'), choice('product', 'budsie')
    ]);
    wrapper.destroy();
  });

  it('opening Other amount starts the visit, typing is silent and each blur reports a custom amount', async () => {
    const wrapper = await renderPage();
    await amountButtons(wrapper).at(3).trigger('click');
    expect(builderEvents()).toEqual([['start', undefined]]);
    const input = wrapper.find('#constructor-custom-amount');
    await input.setValue('7');
    await input.setValue('77');
    await input.trigger('blur');
    await input.setValue('');
    await input.trigger('blur');
    await next(wrapper);
    expect(builderEvents()).toEqual([
      ['start', undefined], choice('amount', 'custom'), choice('amount', 'custom')
    ]);
    wrapper.destroy();
  });

  it('starts on a blocked first Next and sends nothing for another blocked click', async () => {
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleBudsie:US', { status: 'loading' });
    const wrapper = await renderPage();
    await next(wrapper);
    await next(wrapper);
    expect(builderEvents()).toEqual([['start', undefined]]);
    wrapper.destroy();
  });

  it('sends start before personalize for a successful first Next and again on every entry to step 2', async () => {
    const wrapper = await renderPage();
    await next(wrapper);
    expect(builderEvents()).toEqual([['start', undefined], ['personalize', { type: 'budsie', upgrades: false }]]);
    await wrapper.find('._back').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await next(wrapper);
    expect(builderEvents().slice(2)).toEqual([
      choice('upgrades', true), ['personalize', { type: 'budsie', upgrades: true }]
    ]);
    wrapper.destroy();
  });

  it('derives the personalize type from the selection, not from the typed number', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 1, am_open_amount_max: 500 },
      specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: 2000 } }
    });
    const wrapper = await renderPage();
    const personalizeEvents = () => builderEvents().filter(([name]) => name === 'personalize').map(([, payload]) => payload);
    const advance = async () => {
      await next(wrapper);
      await wrapper.find('._back').trigger('click');
    };
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await chooseRadio(wrapper, 'plush', 'selfie');
    await advance();
    await chooseRadio(wrapper, 'plush', 'commission');
    await advance();
    await amountButtons(wrapper).at(0).trigger('click');
    await advance();
    await amountButtons(wrapper).at(3).trigger('click');
    await wrapper.find('#constructor-custom-amount').setValue('50');
    await advance();
    expect(personalizeEvents()).toEqual([
      { type: 'selfie', upgrades: true },
      { type: 'commission', upgrades: false },
      { type: 'amount_preset', upgrades: undefined },
      { type: 'amount_custom', upgrades: undefined }
    ]);
    wrapper.destroy();
  });

  it('reports design, delivery and email destination without private values', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: {
        ...mockProducts.am_gift_card,
        gift_card_images_data: [
          ...mockProducts.am_gift_card.gift_card_images_data,
          { ...mockProducts.am_gift_card.gift_card_images_data[0], id: 5, title: 'Second' }
        ]
      }
    };
    const wrapper = await renderPage();
    await next(wrapper);
    jest.mocked(EventBus.$emit).mockClear();
    await wrapper.findAll('.constructor-preview-panel input[type=radio]').at(1).trigger('input');
    await wrapper.find('#constructor-recipient').setValue('Alex Private');
    await wrapper.find('#constructor-email').setValue('private@example.com');
    await wrapper.find('#constructor-sender').setValue('Sam');
    await wrapper.find('.constructor-fields input[type=checkbox]').setChecked();
    await wrapper.find('.constructor-fields input[type=checkbox]').setChecked(false);
    await chooseRadio(wrapper, 'delivery', 'date');
    expect(builderEvents()).toEqual([
      choice('design', 'Second'),
      choice('email_to', 'buyer'),
      choice('email_to', 'recipient'),
      choice('delivery', 'scheduled')
    ]);
    wrapper.destroy();
  });
});
