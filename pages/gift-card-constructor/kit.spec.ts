import { chooseDelivery, chooseRadio, fillNames, flush, mockGetters, mockProduct, mockProducts, pressBar, renderPage, renderProductPage, resetPageState, selectValue } from './page-fixtures';

describe('Gift card constructor page: seasonal kit and translations', () => {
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

  it('fills in every placeholder with the real CSV on all three steps and for both destinations', async () => {
    const wrapper = await renderProductPage();
    try {
      const placeholders = () => wrapper.text().match(/\{\w+\}/g);
      expect(placeholders()).toBeNull();
      await pressBar(wrapper);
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

  describe('in season', () => {
    // The kit ends the constructor section, after the whole form and the action bar, and before How it works.
    const kitPlace = (wrapper: Awaited<ReturnType<typeof renderPage>>) => {
      const children = Array.from(wrapper.find('._constructor').element.children);
      const kit = children.findIndex(child => child.classList.contains('_kit'));
      return {
        last: kit === children.length - 1,
        afterBar: kit > children.findIndex(child => child.classList.contains('_bar')),
        afterForm: kit > children.findIndex(child => child.classList.contains('_layout'))
      };
    };

    it('shows one kit link below the whole form and bar on every step and after edits', async () => {
      jest.useFakeTimers({ doNotFake: ['setTimeout', 'nextTick'] }).setSystemTime(new Date('2026-12-01T12:00:00Z'));
      const wrapper = await renderPage();
      jest.useRealTimers();
      try {
        const check = () => {
          expect(wrapper.findAll('._kit')).toHaveLength(1);
          expect(wrapper.find('._kit a').attributes('href')).toBe('/gift-box/');
          expect(kitPlace(wrapper)).toEqual({ last: true, afterBar: true, afterForm: true });
          const main = Array.from(wrapper.find('main').element.children);
          expect(main.findIndex(child => child.classList.contains('_constructor')))
            .toBeLessThan(main.findIndex(child => child.classList.contains('gift-cards-how-it-works')));
        };
        check();
        await fillNames(wrapper);
        await wrapper.find('[data-next]').trigger('click');
        await flush();
        check();
        await chooseRadio(wrapper, 'product', 'budsie');
        await pressBar(wrapper);
        check();
        await wrapper.find('[data-edit-card]').trigger('click');
        await flush();
        check();
        await wrapper.find('[data-next]').trigger('click');
        await flush();
        check();
        wrapper.destroy();
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
