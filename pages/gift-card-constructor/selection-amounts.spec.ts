import {
  mockDispatch,
  mockProducts,
  mockGetters,
  selectField,
  selectValue,
  chooseRadio,
  renderPage,
  resetPageState
} from './page-fixtures';
import Vue from 'vue';

describe('Gift card constructor page: selection and amounts', () => {
  beforeEach(resetPageState);

  it.each(['[data-next]', '._mobile-bar button'])('keeps the empty gift on step 1 and scrolls the amount group from %s', async action => {
    const wrapper = await renderPage();
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    expect((wrapper.vm as any).amount).toBeUndefined();
    expect(wrapper.find('.constructor-summary ._value-amount').text()).toBe('—');
    expect(wrapper.find('.constructor-preview').text()).toContain('—');
    expect(wrapper.find('._mobile-bar ._bar-value strong').text()).toBe('—');
    expect(wrapper.find('._quantity').exists()).toBe(false);
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    expect(wrapper.find('[data-next]').attributes('aria-disabled')).toBeUndefined();
    await wrapper.find(action).trigger('click');
    expect((wrapper.vm as any).step).toBe(1);
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(wrapper.find('._amounts').element);
    scroll.mockRestore();
    wrapper.destroy();
  });

  it.each([{ status: 'loading' }, { status: 'failed' }, {
    status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: null } }
  }])('clears a preset and scrolls to the amount group while the product calculation is %j', async entry => {
    const entries = mockGetters['giftCard/shippingAndTaxRates'];
    const loaded = entries['simpleForeversDog_small:US'];
    Vue.set(entries, 'simpleForeversDog_small:US', entry);
    const wrapper = await renderPage();
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await wrapper.findAll('._amounts button').at(1).trigger('click');
    await chooseRadio(wrapper, 'product', 'forevers_10');
    expect((wrapper.vm as any).amount).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.vm as any).step).toBe(1);
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(wrapper.find('._amounts').element);
    await wrapper.findAll('._amounts button').at(0).trigger('click');
    Vue.set(entries, 'simpleForeversDog_small:US', loaded);
    await Vue.nextTick();
    expect((wrapper.vm as any).amount).toBe(5000);
    expect((wrapper.vm as any).step).toBe(1);
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('renders every country without missing-translation warnings using the real CSV and vue-i18n', async () => {
    const warn = jest.spyOn(console, 'warn');
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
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
    await chooseRadio(wrapper, 'product', 'pet_photo_blankets');
    check();
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    check();
    await wrapper.find('[data-next]').trigger('click');
    expect(wrapper.find('._layout > ._preview .constructor-preview-panel').exists()).toBe(true);
    expect(wrapper.findAll('.constructor-preview-panel')).toHaveLength(1);
    wrapper.destroy();
  });

  it('shows eight product cards in two groups with only current variant prices', async () => {
    const wrapper = await renderPage();
    const selection = wrapper.find('.constructor-selection');
    const groups = selection.findAll('._products-group');
    expect(groups.wrappers.map(group => group.findAll('._product-option').length)).toEqual([4, 4]);
    expect(groups.at(1).find('._other-title').text()).toBe('Looking for something different?');
    expect(groups.at(0).find('._other-title').exists()).toBe(false);
    expect(selection.findAll('._product-name').wrappers.map(name => name.text())).toEqual([
      'Forevers 10"', 'Forevers 16"', 'Forevers 24"', 'Huggables', 'Golf Head Covers',
      'Pajamas', 'Pet Pillows', 'Pet Photo Blankets'
    ]);
    expect(selection.findAll('._product-variant').wrappers.map(name => name.text())).toEqual([
      'Short Shirt & Shorts set', '18"', 'Woven 50" × 60"'
    ]);
    expect(selection.findAll('._product-price').wrappers.map(price => price.text())).toEqual([
      '$139.00', '$249.00', '$369.00', '$129.95', '$79.00', '$59.00', '$69.00', '$89.00'
    ]);
    expect(selection.findAll('._product-caption').wrappers.slice(0, 3).map(caption => caption.text())).toEqual([
      'Best for small pets & taking everywhere!', 'A great size for all pets!', 'Great for larger pets & bigger hugs!'
    ]);
    expect(selection.findAll('._product-image img').wrappers.slice(0, 3).map(image => image.attributes('src'))).toEqual([
      '/assets/giftcards/forevers/10.webp', '/assets/giftcards/forevers/16.webp', '/assets/giftcards/forevers/24.webp'
    ]);
    expect(selection.findAll('._product-image').wrappers.map(image => image.classes('-transparent'))).toEqual(
      [true, true, true]
    );
    expect(selection.findAll('._product-badge').wrappers.map(badge => badge.text())).toEqual(['Most Popular']);
    expect(selection.findAll('._product-option').at(1).find('._product-badge').exists()).toBe(true);
    const blocks = selection.findAll('._block');
    expect(blocks.at(0).find('._question').text()).toBe('Is this gift for someone who has lost a pet?');
    expect(blocks.at(1).find('._question').text()).toBe('Already have a budget in mind?');
    expect(blocks.at(1).find('._help').text()).toBe('Choose your own gift card amount.');
    expect(blocks.at(1).findAll('._amounts button').wrappers.map(button => button.text())).toEqual(['$50', '$100', '$150', 'Other amount']);
    expect(blocks.at(2).find('._question').text()).toBe('Not sure how much to give?');
    expect(blocks.at(2).find('._help').text().replace(/\s+/g, ' ')).toBe('Use our calculator to find out. Your friend can still choose anything they love at mypetsies.com.');
    expect(blocks.at(2).findAll('._product-option')).toHaveLength(8);
    expect(selection.text()).not.toContain('Prefer to choose your own amount?');
    expect(selection.text()).not.toContain('No pet photos needed');
    expect(selection.find('del').exists()).toBe(false);
    expect((wrapper.vm as any).productId).toBe('');
    expect(selection.findAll('._product-option.sf-radio--is-active')).toHaveLength(0);
    wrapper.destroy();
  });

  it('prices each Forevers size and fixed variant separately and keeps the other choices', async () => {
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await chooseRadio(wrapper, 'product', 'forevers_24');
    expect((wrapper.vm as any).amount).toBe(78000);
    expect((wrapper.vm as any).quantity).toBe(2);
    expect(selectField(wrapper, 'constructor-country')?.props('value')).toBe('CA');
    expect(wrapper.find('.constructor-summary').text()).toContain('2 × Forevers 24"');
    await chooseRadio(wrapper, 'product', 'pajamas');
    expect(wrapper.find('.constructor-summary').text()).toContain('2 × Pajamas · Short Shirt & Shorts set');
    expect(wrapper.find('.constructor-summary').text()).toContain('$59.00 each');
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/plush|Sneak/);
    wrapper.destroy();
  });

  it('restores the preview when changing from an unavailable product to an available product', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, petsies_blankets_woven_size_50x60: undefined
    };
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'pet_photo_blankets');
    expect(wrapper.find('._error[role=alert]').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary').exists()).toBe(true);
    expect(wrapper.find('.constructor-preview').exists()).toBe(true);
    expect(wrapper.findAll('._product-price').wrappers.map(price => price.text())).toHaveLength(7);
    await chooseRadio(wrapper, 'product', 'forevers_10');
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
    wrapper.destroy();
  });

  it('lets an amount bypass unavailable product rates and omits builder choices', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    Vue.set(mockGetters, 'giftCard/shippingAndTaxRates', {});
    const wrapper = await renderPage();
    expect(wrapper.find('._error[role=alert]').exists()).toBe(false);
    expect(wrapper.find('.constructor-summary').exists()).toBe(true);
    expect(wrapper.find('.constructor-preview').exists()).toBe(true);
    const buttons = wrapper.findAll('.constructor-selection ._amounts button');
    expect(buttons.wrappers.map(button => button.text())).toEqual(['$50', '$100', '$150', 'Other amount']);
    await buttons.at(3).trigger('click');
    await wrapper.find('#constructor-custom-amount').setValue('117');
    expect(wrapper.find('.constructor-summary .constructor-preview').exists()).toBe(true);
    expect(wrapper.find('.constructor-summary ._value-amount').text()).toBe('$117.00');
    expect(wrapper.find('.constructor-summary ._explanation').text()).toContain('Good for anything at mypetsies.com');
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
      expect(wrapper.find('.constructor-selection .sf-input__error-message div').exists()).toBe(true);
      expect((wrapper.vm as any).canContinue).toBe(false);
    }
    for (const value of ['5', '117', '2100']) {
      await amount.setValue(value);
      expect(wrapper.find('.constructor-summary .constructor-preview').text()).toContain(`$${Number(value).toLocaleString('en-US')}.00`);
      expect(wrapper.find('.constructor-selection .sf-input__error-message div').exists()).toBe(false);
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
    status: 'loaded', rates: { goodsTaxRate: 0, shippingTaxRate: 0, regionTaxRates: {}, prices: { 1: null } }
  }])('keeps an amount usable when product rates are %j', async entry => {
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleForeversDog_small:US', entry);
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

  it('restores the configuration after selecting an amount or a product without an upgrade', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
    expect(wrapper.find('.constructor-summary').text()).toContain('$50.00');
    expect(wrapper.find('.constructor-summary').text()).not.toMatch(/shipping|upgrades|rounding/i);
    await chooseRadio(wrapper, 'product', 'pet_photo_blankets');
    expect(wrapper.find('.constructor-upgrades').exists()).toBe(false);
    expect(wrapper.find('.constructor-summary').text()).toContain('Pet Photo Blankets');
    expect(wrapper.find('.constructor-summary').text()).not.toContain('Sneak Peek');
    await chooseRadio(wrapper, 'product', 'forevers_10');
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('value')).toBe(2);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(true);
    expect(selectField(wrapper, 'constructor-country')?.props('value')).toBe('CA');
    wrapper.destroy();
  });

  it('clears the visible product radio for amounts and restores the saved configuration', async () => {
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
    const radios = () => wrapper.findAll('.constructor-selection input[name="product"]');
    const checked = () => radios().wrappers.filter(radio => (radio.element as HTMLInputElement).checked);
    await wrapper.find('.a-custom-product-quantity .-up').trigger('click');
    await wrapper.find('input[name=constructor-upgrades]').setChecked();
    await selectValue(wrapper, 'constructor-country', 'CA');
    expect(checked().map(radio => (radio.element as HTMLInputElement).value)).toEqual(['forevers_10']);
    for (let index = 0; index < 4; index++) {
      await wrapper.findAll('.constructor-selection ._amounts button').at(index).trigger('click');
      expect(checked()).toHaveLength(0);
      expect(wrapper.findAll('.constructor-selection ._product-option.sf-radio--is-active')).toHaveLength(0);
      expect(wrapper.find('.constructor-selection ._products').classes()).toContain('-amount-selected');
    }
    await radios().at(0).trigger('input');
    expect(checked().map(radio => (radio.element as HTMLInputElement).value)).toEqual(['forevers_10']);
    expect(wrapper.find('.constructor-selection ._products').classes()).not.toContain('-amount-selected');
    expect(wrapper.findComponent({ name: 'ACustomProductQuantity' }).props('value')).toBe(2);
    expect((wrapper.find('input[name=constructor-upgrades]').element as HTMLInputElement).checked).toBe(true);
    expect(selectField(wrapper, 'constructor-country')?.props('value')).toBe('CA');
    expect(radios()).toHaveLength(8);
    await radios().at(1).trigger('input');
    expect(checked()).toHaveLength(1);
    await wrapper.findAll('.constructor-selection ._amounts button').at(2).trigger('click');
    expect(checked()).toHaveLength(0);
    expect(wrapper.findAll('.constructor-selection ._product-option.sf-radio--is-active')).toHaveLength(0);
    await radios().at(7).trigger('input');
    expect(checked().map(radio => (radio.element as HTMLInputElement).value)).toEqual(['pet_photo_blankets']);
    await wrapper.findAll('.constructor-selection ._amounts button').at(2).trigger('click');
    expect(checked()).toHaveLength(0);
    wrapper.destroy();
  });

  it('shows the Other amount error only after leaving the field or pressing Next', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    const wrapper = await renderPage();
    const alert = () => wrapper.find('.constructor-selection .sf-input__error-message div').exists();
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
    for (const action of ['[data-next]', '._mobile-bar button']) {
      await wrapper.findAll('.constructor-selection ._amounts button').at(0).trigger('click');
      await openOther();
      expect(alert()).toBe(false);
      await wrapper.find(action).trigger('click');
      expect(alert()).toBe(true);
      expect((wrapper.vm as any).step).toBe(1);
    }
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
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(wrapper.find('._custom-amount').element);
    expect((wrapper.vm as any).step).toBe(1);
    await chooseRadio(wrapper, 'product', 'forevers_10');
    Vue.set(mockGetters['giftCard/shippingAndTaxRates'], 'simpleForeversDog_small:US', { status: 'failed' });
    await Vue.nextTick();
    scroll.mockClear();
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(wrapper.find('._amounts').element);
    expect((wrapper.vm as any).step).toBe(1);
    scroll.mockRestore();
    wrapper.destroy();
  });

  it('keeps the form through the top back link', async () => {
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('#constructor-recipient').setValue('Alex');
    await chooseRadio(wrapper, 'delivery', 'date');
    await wrapper.find('._heading button').trigger('click');
    await wrapper.findAll('.constructor-selection ._amounts button').at(1).trigger('click');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe('Alex');
    expect((wrapper.find('input[name=delivery][value=date]').element as HTMLInputElement).checked).toBe(true);
    expect(wrapper.find('.constructor-mini-summary').text()).toContain('$100.00');
    wrapper.destroy();
  });

  it('offers every assigned design, including only new templates, across products', async () => {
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
    await chooseRadio(wrapper, 'product', 'forevers_10');
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    await chooseRadio(wrapper, 'design', '32');
    await wrapper.find('[data-edit]').trigger('click');
    await chooseRadio(wrapper, 'product', 'huggables');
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
    await chooseRadio(wrapper, 'product', 'forevers_10');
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
    await chooseRadio(wrapper, 'product', 'forevers_10');
    expect(wrapper.text()).toContain('Gift options could not be loaded. Please try again later.');
    expect(wrapper.find('[data-next]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('$154.95');
    expect(mockDispatch).not.toHaveBeenCalledWith('cart/addItem', expect.anything());
    wrapper.destroy();
  });

  it('keeps an incomplete or nonnumeric amount from throwing and blocks Next until it is valid', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card, am_open_amount_min: 5, am_open_amount_max: 2100 }
    };
    const wrapper = await renderPage();
    await wrapper.findAll('.constructor-selection ._amounts button').at(3).trigger('click');
    await wrapper.find('#constructor-custom-amount').setValue('50');
    expect((wrapper.vm as any).amountError).toBe('');
    // Safari's text-typed number input reports pasted text such as "$50" without a value.
    const input = wrapper.findComponent({ name: 'SfInput' });
    input.vm.$emit('input');
    await Vue.nextTick();
    expect((wrapper.vm as any).customAmount).toBe('');
    expect((wrapper.vm as any).amountError).not.toBe('');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.vm as any).step).toBe(1);
    expect(wrapper.find('.constructor-selection .sf-input__error-message div').exists()).toBe(true);
    const amountInput = wrapper.find('#constructor-custom-amount');
    expect(amountInput.attributes('aria-invalid')).toBe('true');
    expect(wrapper.find(`#${amountInput.attributes('aria-describedby')}`).text()).not.toBe('');
    await wrapper.find('#constructor-custom-amount').setValue('60');
    expect((wrapper.vm as any).amountError).toBe('');
    await wrapper.find('[data-next]').trigger('click');
    expect((wrapper.vm as any).step).toBe(2);
    wrapper.destroy();
  });

  it('scrolls from mobile Next to the amount selector when the selected gift cannot be priced', async () => {
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, sneak_peek: undefined };
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
    const scroll = jest.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await wrapper.find('._mobile-bar button').trigger('click');
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(wrapper.find('._amounts').element);
    expect((wrapper.vm as any).step).toBe(1);
    scroll.mockRestore();
    wrapper.destroy();
  });
});
