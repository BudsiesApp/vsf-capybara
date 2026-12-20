import { chooseRadio, mockGetters, mockProduct, mockProducts, renderPage, renderProductPage, resetPageState, selectValue } from './page-fixtures';

describe('Gift card constructor page: seasonal kit and translations', () => {
  beforeEach(resetPageState);

  it('renders every country without missing-translation warnings using the real CSV and vue-i18n', async () => {
    const warn = jest.spyOn(console, 'warn');
    const wrapper = await renderProductPage();
    try {
      for (const option of (wrapper.findComponent({ name: 'GiftCardConstructor' }).vm as any).countryOptions) {
        await selectValue(wrapper, 'constructor-country', option.code);
      }
      await wrapper.find('[data-next]').trigger('click');
      expect(warn.mock.calls.filter(call => String(call[0]).includes('[vue-i18n]'))).toEqual([]);
    } finally {
      wrapper.destroy();
      warn.mockRestore();
    }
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
    const wrapper = await renderProductPage();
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
});
