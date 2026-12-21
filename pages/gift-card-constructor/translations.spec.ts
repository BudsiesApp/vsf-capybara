import { chooseDelivery, flush, mockGetters, selectValue, renderProductPage, resetPageState } from './page-fixtures';

describe('Gift card constructor page: translations', () => {
  beforeEach(resetPageState);

  it('finds every translation in the real CSV on all three steps, both destinations and every country', async () => {
    const warn = jest.spyOn(console, 'warn');
    const wrapper = await renderProductPage();
    try {
      for (const option of (wrapper.findComponent({ name: 'GiftCardConstructor' }).vm as any).countryOptions) {
        await selectValue(wrapper, 'constructor-country', option.code);
      }
      await wrapper.find('[data-bar-action]').trigger('click');
      await flush();
      await chooseDelivery(wrapper, 'self');
      await chooseDelivery(wrapper, 'direct');
      await wrapper.find('[data-edit-card]').trigger('click');
      await flush();
      expect(warn.mock.calls.filter(call => String(call[0]).includes('[vue-i18n]'))).toEqual([]);
    } finally {
      wrapper.destroy();
      warn.mockRestore();
    }
  });

  it('supplies the amount headings and the complete printing guide from the real CSV', async () => {
    const warn = jest.spyOn(console, 'warn');
    const wrapper = await renderProductPage();
    try {
      expect(wrapper.find('._step-title').text()).toBe('Gift card amount');
      expect(wrapper.findAll('.constructor-selection ._question').wrappers.slice(0, 2).map(heading => heading.text())).toEqual([
        'Choose an amount',
        'Or pick a product to estimate the total'
      ]);
      await wrapper.find('[data-print-guide]').trigger('click');
      const guide = wrapper.find('.constructor-print-guide').text().replace(/\s+/g, ' ');
      expect(guide).toContain('Choose “Email it to me” at delivery. After checkout, we’ll email you links to a personalized PDF and a high-resolution 4 × 6 PNG to print at home or at a photo shop.');
      expect(guide).toContain('Download the high-resolution 4 × 6 PNG from your email.');
      expect(guide).not.toContain('You arrange the printing');
      expect(warn.mock.calls.filter(call => String(call[0]).includes('[vue-i18n]'))).toEqual([]);
    } finally {
      wrapper.destroy();
      warn.mockRestore();
    }
  });

  it('finds every translation in the real CSV when only immediate delivery is available', async () => {
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => undefined;
    const warn = jest.spyOn(console, 'warn');
    const wrapper = await renderProductPage();
    try {
      expect(wrapper.text()).toContain('Arrives by email in minutes.');
      await wrapper.find('[data-bar-action]').trigger('click');
      await flush();
      await chooseDelivery(wrapper, 'direct');
      expect(wrapper.text()).toContain('Send it right after checkout.');
      expect(warn.mock.calls.filter(call => String(call[0]).includes('[vue-i18n]'))).toEqual([]);
    } finally {
      wrapper.destroy();
      warn.mockRestore();
    }
  });
});
