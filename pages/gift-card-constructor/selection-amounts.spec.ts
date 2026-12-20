import {
  mockDispatch,
  mockProduct,
  mockProducts,
  mockGetters,
  selectField,
  selectValue,
  chooseRadio,
  renderProductPage as renderPage,
  resetPageState
} from './page-fixtures';
import Vue from 'vue';

describe('Gift card constructor page: selection and amounts', () => {
  beforeEach(resetPageState);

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

  it('places the step-one preview after the gift heading for products and amounts', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'specialtyCommission:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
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

  it('shows only current catalog prices on all three product cards', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, specialtyCommission_bundle: mockProduct(6, 'specialtyCommission_bundle', 315, 299)
    };
    const wrapper = await renderPage();
    const selection = wrapper.find('.constructor-selection');
    expect(selection.findAll('._plush-option')).toHaveLength(3);
    expect(selection.findAll('._plush-price').wrappers.map(price => price.text())).toEqual(['$139.00', '$129.95', '$299.00']);
    expect(selection.find('del').exists()).toBe(false);
    expect(selection.findAll('._plush-name').wrappers.map(name => name.text())).toEqual(['Budsie', 'Selfie', 'Specialty Commission']);
    wrapper.destroy();
  });

  it('starts without an amount or plush and keeps Next on step one until a choice is ready', async () => {
    const wrapper = await renderPage({ selectBudsie: false });
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    scroll.mockClear();
    expect((wrapper.vm as any).plush).toBe('');
    expect((wrapper.vm as any).amount).toBeUndefined();
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary ._value-amount').text()).toBe('—');
    expect(wrapper.find('._error[role=alert]').exists()).toBe(false);
    expect(wrapper.find('.constructor-selection ._quantity').exists()).toBe(false);
    expect(wrapper.find('.constructor-selection ._ship').exists()).toBe(false);
    expect(wrapper.find('.constructor-upgrades').exists()).toBe(false);
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    expect(wrapper.find('._bar-value strong').text()).toBe('—');
    expect(wrapper.findAll('.constructor-selection input[name="plush"]')
      .wrappers.filter(radio => (radio.element as HTMLInputElement).checked)).toHaveLength(0);

    await wrapper.find('._mobile-bar button').trigger('click');
    expect(scroll.mock.instances[0]).toBe(wrapper.find('._amounts').element);
    expect((wrapper.vm as any).step).toBe(1);
    scroll.mockClear();
    await wrapper.find('[data-next]').trigger('click');
    expect(scroll.mock.instances[0]).toBe(wrapper.find('._amounts').element);
    expect((wrapper.vm as any).step).toBe(1);

    await chooseRadio(wrapper, 'plush', 'budsie');
    expect((wrapper.vm as any).amount).toBeDefined();
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.vm as any).step).toBe(2);

    await wrapper.find('._heading button').trigger('click');
    expect((wrapper.vm as any).plush).toBe('budsie');
    expect((wrapper.vm as any).step).toBe(1);
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('restores the preview when changing from an unavailable product to an available product', async () => {
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'plush', 'commission');
    expect(wrapper.find('._error[role=alert]').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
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
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
    const buttons = wrapper.findAll('.constructor-selection ._amounts button');
    expect(buttons.wrappers.map(button => button.text())).toEqual(['$50', '$100', '$150', 'Other amount']);
    await buttons.at(3).trigger('click');
    await wrapper.find('#constructor-custom-amount').setValue('117');
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary ._value-amount').text()).toBe('$117.00');
    expect(wrapper.find('.constructor-summary ._explanation').text()).toContain('Good for anything they dream up');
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
      await amount.trigger('blur');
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

  it.each([undefined, [25, 500]])('offers fixed quick picks before the calculator regardless of indexed presets %j', async presets => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, am_gift_card_prices: presets }
    };
    const wrapper = await renderPage();
    const blocks = wrapper.findAll('.constructor-selection > ._block');
    expect(blocks.at(0).find('._question').text()).toBe('Already have a budget in mind?');
    expect(blocks.at(0).findAll('._amounts button').wrappers.map(button => button.text()))
      .toEqual(['$50', '$100', '$150', 'Other amount']);
    expect(blocks.at(1).find('._question').text()).toBe('Not sure how much to give?');
    expect(blocks.at(1).find('._plush-option').exists()).toBe(true);
    wrapper.destroy();
  });

  it.each([{ status: 'loading' }, { status: 'failed' }, {
    status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: null } }
  }])('keeps an amount usable when product rates are %j', async entry => {
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleBudsie:US', entry);
    const wrapper = await renderPage();
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    expect((wrapper.vm as any).canContinue).toBe(true);
    expect(wrapper.find('.constructor-summary').text()).toContain('$100.00');
    expect(wrapper.find('.constructor-summary > ._card').text().match(/\$100\.00/g)).toHaveLength(1);
    expect(wrapper.find('.constructor-summary ._value-amount').text()).toBe('$100.00');
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/shipping|tax|upgrade|rounding/i);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary ._title').text()).toBe('$100 gift card');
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
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: 2000, 2: 3000, 3: 4000, 4: 5000, 5: 6000 } }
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
    expect(selectField(wrapper, 'constructor-country')?.props('value')).toBe('CA');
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
    expect(selectField(wrapper, 'constructor-country')?.props('value')).toBe('CA');
    expect(radios()).toHaveLength(3);
    await radios().at(1).trigger('input');
    expect(checked()).toHaveLength(1);
    await wrapper.findAll('.constructor-selection ._amounts button').at(2).trigger('click');
    expect(checked()).toHaveLength(0);
    expect(wrapper.findAll('.constructor-selection ._plush-option.sf-radio--is-active')).toHaveLength(0);
    await radios().at(2).trigger('input');
    expect(checked().map(radio => (radio.element as HTMLInputElement).value)).toEqual(['commission']);
    await wrapper.findAll('.constructor-selection ._amounts button').at(2).trigger('click');
    expect(checked()).toHaveLength(0);
    wrapper.destroy();
  });

  it('shows the Other amount error only after leaving the field or pressing Next', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    const wrapper = await renderPage();
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    const alert = () => wrapper.find('.constructor-selection [role=alert]').exists();
    const openOther = () => wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    await openOther();
    expect(alert()).toBe(false);
    expect(wrapper.find('#constructor-custom-amount').attributes('aria-invalid')).toBeUndefined();
    await wrapper.find('#constructor-custom-amount').setValue('4');
    expect(alert()).toBe(false);
    await wrapper.find('#constructor-custom-amount').trigger('blur');
    expect(alert()).toBe(true);
    await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
    await openOther();
    expect(alert()).toBe(false);
    for (const [index, action] of ['[data-next]', '._mobile-bar button'].entries()) {
      await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
      await openOther();
      await wrapper.find('#constructor-custom-amount').setValue(index ? '5.5' : '');
      expect(alert()).toBe(false);
      scroll.mockClear();
      await wrapper.find(action).trigger('click');
      expect(alert()).toBe(true);
      expect(scroll.mock.instances[0]).toBe(wrapper.find('._custom-amount').element);
      expect((wrapper.vm as any).step).toBe(1);
    }
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('scrolls from mobile Next to an invalid amount or unavailable rates', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    const wrapper = await renderPage();
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    scroll.mockClear();
    await wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(scroll.mock.instances[0]).toBe(wrapper.find('._custom-amount').element);
    expect((wrapper.vm as any).step).toBe(1);
    await chooseRadio(wrapper, 'plush', 'budsie');
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleBudsie:US', { status: 'failed' });
    await Vue.nextTick();
    scroll.mockClear();
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(scroll.mock.instances[0]).toBe(wrapper.find('._amounts').element);
    expect((wrapper.vm as any).step).toBe(1);
    scroll.mockRestore();
    wrapper.destroy();
  });

  it.each([{ status: 'loading' }, { status: 'failed' }, {
    status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: null } }
  }])('does not advance from a preset to a product with missing rates: %j', async entry => {
    const wrapper = await renderPage({ selectBudsie: false });
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await wrapper.findAll('._amounts button').at(1).trigger('click');
    expect((wrapper.vm as any).amount).toBe(10000);
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleBudsie:US', entry);
    await chooseRadio(wrapper, 'plush', 'budsie');
    expect((wrapper.vm as any).amount).toBeUndefined();
    for (const action of ['[data-next]', '._mobile-bar button']) {
      scroll.mockClear();
      await wrapper.find(action).trigger('click');
      expect(scroll.mock.instances[0]).toBe(wrapper.find('._amounts').element);
      expect((wrapper.vm as any).step).toBe(1);
    }
    await wrapper.findAll('._amounts button').at(0).trigger('click');
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleBudsie:US', {
      status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: 1000 } }
    });
    await Vue.nextTick();
    expect((wrapper.vm as any).amount).toBe(5000);
    expect((wrapper.vm as any).step).toBe(1);
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('$50.00');
    await wrapper.find('[data-edit]').trigger('click');
    expect(wrapper.findAll('._amounts button').at(0).attributes('aria-pressed')).toBe('true');
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('hides the Creativity Kit out of season', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout', 'nextTick'] }).setSystemTime(new Date('2026-12-20T12:00:00Z'));
    try {
      const wrapper = await renderPage();
      expect(wrapper.find('._kit').exists()).toBe(false);
      wrapper.destroy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('renders the V5 kit block with the live kit image', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout', 'nextTick'] }).setSystemTime(new Date('2026-12-01T12:00:00Z'));
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      CreativityKit_bundle: {
        ...mockProduct(16, 'CreativityKit_bundle', 30), image: 'no_selection', media_gallery: [{ image: '/kit.png' }]
      }
    };
    try {
      const wrapper = await renderPage();
      const kit = wrapper.find('._kit');
      expect(kit.find('img').attributes('src')).toContain('/kit.png');
      expect(kit.find('._kit-title').text()).toBe('Want something to unwrap under the tree?');
      expect(kit.find('._kit-link').text()).toBe('Shop the Creativity Kit →');
      wrapper.destroy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows the kit only on step one and preserves the form through the top back link', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout', 'nextTick'] }).setSystemTime(new Date('2026-12-01T12:00:00Z'));
    const wrapper = await renderPage();
    jest.useRealTimers();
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

  it('lists every design with its complete Admin title in Magento order and keeps the choice across steps', async () => {
    const titles = ['Christmas 2026: Layout A OG', 'Christmas 2026: Snow Day light blue', 'Christmas 2026: Snow Day navy',
      'Christmas 2026: Holly Jolly', 'Christmas 2026: Candy Cane with an especially long title set in Admin'];
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: {
        ...mockProducts.am_gift_card,
        gift_card_images_data: titles.map((title, index) => ({
          id: 61 + index, title, image_path: '/card.png', width: 580, height: 387, elements: []
        }))
      }
    };
    const wrapper = await renderPage();
    await wrapper.find('[data-next]').trigger('click');
    const shown = () => wrapper.findAll('.constructor-preview-panel ._design-title').wrappers.map(title => title.text());
    expect(shown()).toEqual(titles);
    await chooseRadio(wrapper, 'design', '65');
    await wrapper.find('._heading button._back').trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.vm as any).designId).toBe(65);
    expect(shown()).toEqual(titles);
    wrapper.destroy();
  });

  it('does not value or submit a gift when a configured upgrade product is missing', async () => {
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, sneak_peek: undefined };
    const wrapper = await renderPage();
    expect(wrapper.text()).toContain('Gift options could not be loaded. Please try again later.');
    expect(wrapper.find('[data-next]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('$174.95');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    wrapper.destroy();
  });
});
