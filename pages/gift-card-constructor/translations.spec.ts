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
      await wrapper.find('[data-print-guide]').trigger('click');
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
