import { chooseDelivery, flush, mockGetters, selectValue, renderProductPage, resetPageState } from './page-fixtures';

describe('Gift card constructor page: translations', () => {
  beforeEach(resetPageState);

  it('renders every country without missing-translation warnings using the real CSV and vue-i18n', async () => {
    const warn = jest.spyOn(console, 'warn');
    const wrapper = await renderProductPage();
    try {
      for (const option of (wrapper.findComponent({ name: 'GiftCardConstructor' }).vm as any).countryOptions) {
        await selectValue(wrapper, 'constructor-country', option.code);
      }
      await wrapper.find('[data-bar-action]').trigger('click');
      expect(warn.mock.calls.filter(call => String(call[0]).includes('[vue-i18n]'))).toEqual([]);
    } finally {
      wrapper.destroy();
      warn.mockRestore();
    }
  });

  it('fills in every placeholder with the real CSV on all three steps and for both destinations', async () => {
    const wrapper = await renderProductPage();
    try {
      const placeholders = () => wrapper.text().match(/\{\w+\}/g);
      expect(placeholders()).toBeNull();
      await wrapper.find('[data-bar-action]').trigger('click');
      await flush();
      expect(placeholders()).toBeNull();
      await chooseDelivery(wrapper, 'direct');
      expect(placeholders()).toBeNull();
      await wrapper.find('[data-edit-card]').trigger('click');
      await flush();
      expect(placeholders()).toBeNull();
    } finally {
      wrapper.destroy();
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
