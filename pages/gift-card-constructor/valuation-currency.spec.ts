import {
  mockPush,
  mockDispatch,
  mockProduct,
  mockProducts,
  mockGetters,
  selectValue,
  chooseRadio,
  renderPage,
  resetPageState
} from './page-fixtures';
import Vue from 'vue';

describe('Gift card constructor page: valuation and currency', () => {
  beforeEach(resetPageState);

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
