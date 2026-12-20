import {
  mockDispatch,
  mockEvents,
  mockProducts,
  mockGetters,
  mockSettings,
  mockStore,
  mockI18n,
  selectField,
  chooseRadio,
  renderPage,
  resetPageState
} from './page-fixtures';
import Vue from 'vue';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { createLocalVue, mount } from '@vue/test-utils';
import { createRenderer } from 'vue-server-renderer';
import routes from 'theme/router';
import GiftCardConstructor from '../GiftCardConstructor.vue';

describe('Gift card constructor page: routing and server rendering', () => {
  beforeEach(resetPageState);

  it('reports the gift card product once, even when the buyer moves between steps', async () => {
    const emit = jest.mocked(EventBus.$emit).mockClear();
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('._back').trigger('click');
    expect(emit.mock.calls.filter(([event]) => event === 'product-page-show')).toEqual([
      ['product-page-show', mockProducts.am_gift_card]
    ]);
    wrapper.destroy();
  });

  it('waits for a late product and does not report it again on a catalog refresh', async () => {
    const emit = jest.mocked(EventBus.$emit).mockClear();
    mockGetters['product/getProductBySkuDictionary'] = {};
    const wrapper = await renderPage();
    expect(emit).not.toHaveBeenCalled();
    mockGetters['product/getProductBySkuDictionary'] = mockProducts;
    await Vue.nextTick();
    mockGetters['product/getProductBySkuDictionary'] = { ...mockProducts, am_gift_card: { ...mockProducts.am_gift_card } };
    await Vue.nextTick();
    expect(emit.mock.calls).toEqual([['product-page-show', mockProducts.am_gift_card]]);
    wrapper.destroy();
  });

  it('serves the constructor at the gift cards route', async () => {
    const route = routes.find(item => item.name === 'gift-cards');
    expect(route).toMatchObject({ path: '/giftcards/', component: expect.any(Function) });
    expect((await route.component()).default).toBe(GiftCardConstructor);
  });

  it('takes the page title and description from the gift card product, as the old page did', async () => {
    mockGetters['product/getProductBySkuDictionary'] = {
      ...mockProducts,
      am_gift_card: { ...mockProducts.am_gift_card, meta_title: 'Petsies Gift Cards', meta_description: 'Give a Petsies plush' }
    };
    const wrapper = await renderPage();
    const metaInfo = (wrapper.vm.$options as any).metaInfo.call(wrapper.vm);
    expect(metaInfo.title).toBe('Petsies Gift Cards');
    expect(metaInfo.meta).toEqual([{ vmid: 'description', name: 'description', content: 'Give a Petsies plush' }]);
    wrapper.destroy();
  });

  it('keeps all constructor divs outside phrasing containers', async () => {
    const wrapper = await renderPage();
    try {
      const assertValidContainers = () => {
        for (const block of wrapper.findAll('div').wrappers) {
          expect(block.element.parentElement?.closest('p, span, strong, small, em, b, i')).toBeNull();
        }
      };
      assertValidContainers();
      await chooseRadio(wrapper, 'product', 'forevers_10');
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
      const sourceFile = options.name === 'GiftCardConstructor'
        ? require('path').join(__dirname, '../GiftCardConstructor.vue')
        : require('path').join(__dirname, '../../components/gift-card-constructor', `${options.name}.vue`);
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
    useRealControls(GiftCardConstructor);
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
      await ((GiftCardConstructor as any).options || GiftCardConstructor).asyncData({ store: mockStore });
      const html = await createRenderer().renderToString(new Vue({ i18n: mockI18n, render: h => h(GiftCardConstructor) }));
      expect(html).not.toContain('constructor-country');
      expect(html).toContain('For your favorite pet person');
      expect(html).toContain('How it works');
      expect(html).toContain('Meet the pets behind the plushies');
      expect(html).toContain('Gift card questions');
      for (const name of ['Forevers 10&quot;', 'Forevers 16&quot;', 'Forevers 24&quot;', 'Golf Head Covers', 'Huggables', 'Pajamas', 'Pet Pillows', 'Pet Photo Blankets']) {
        expect(html).toContain(name);
      }
      expect(html).not.toMatch(/Budsie|Selfie/);
      expect(html).toContain('—');
      expect(html).not.toContain('$155');
      expect(mockDispatch.mock.calls.filter(call => call[0] === 'giftCard/loadShippingAndTaxRates')).toHaveLength(0);
      const serverPage = document.createElement('div');
      serverPage.innerHTML = html;
      const serverSelections = () => [...serverPage.querySelectorAll('.constructor-selection ._destination')].map(field => [
        field.querySelector('.multiselect__single')?.textContent?.trim(),
        (field.querySelector('.multiselect__input') as HTMLInputElement | null)?.value
      ]);
      expect(serverSelections()).toEqual([]);
      const serverZone = serverPage.querySelector('[name=constructor-timezone]');
      expect(serverZone).toBeNull();
      expect(serverPage.querySelectorAll('input[name=delivery]')).toHaveLength(2);
      const serverRoot = serverPage.firstElementChild as HTMLElement;
      const serverPreview = serverRoot.querySelector('.constructor-summary ._viewport') as HTMLElement;
      expect(serverPreview.getAttribute('style')).toContain('aspect-ratio:580 / 259');
      expect(serverPreview.getAttribute('style')).not.toContain('height:259px');
      expect(serverPreview.querySelector('._fluid-background')).not.toBeNull();
      expect((serverPreview.querySelector('._canvas') as HTMLElement).style.visibility).toBe('hidden');
      expect(serverRoot.querySelector('[data-next]')?.getAttribute('aria-disabled')).toBeNull();
      expect(serverRoot.querySelector('[data-next]')?.getAttribute('disabled')).toBeNull();
      expect(serverRoot.querySelectorAll('input[name=product]:checked')).toHaveLength(0);
      expect(serverRoot.querySelector('._note')).toBeNull();
      expect(serverRoot.getAttribute('data-server-rendered')).toBe('true');
      const client = new Vue({ i18n: mockI18n, render: h => h(GiftCardConstructor) });
      try {
        client.$mount(serverRoot, true);
        await Vue.nextTick();
        expect(client.$el).toBe(serverRoot);
        expect(serverPage.firstElementChild).toBe(serverRoot);
        expect(serverRoot.querySelectorAll('input[name=delivery]')).toHaveLength(3);
        expect(serverSelections()).toEqual([]);
        expect(serverRoot.querySelectorAll('input[name=product]:checked')).toHaveLength(0);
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
          if (this.$options.name === 'GiftCardConstructor') {
            expect((this as any).timezone).toBe('');
          }
        }
      });
      const wrapper = mount(GiftCardConstructor, { localVue, i18n: mockI18n, mocks: { $t: (key: string) => key } });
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

  it('reports the page as rendered once it is mounted, and once only across step changes', async () => {
    const emitPageRenderedEvent = require('src/modules/shared').emitPageRenderedEvent as jest.Mock;
    emitPageRenderedEvent.mockClear();
    const wrapper = await renderPage();
    await chooseRadio(wrapper, 'product', 'forevers_10');
    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(1);
    await wrapper.find('[data-next]').trigger('click');
    await wrapper.find('[data-edit]').trigger('click');
    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(1);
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

  it('keeps a sender name the guest typed when the session starts afterwards', async () => {
    const wrapper = await renderPage();
    await wrapper.find('#constructor-sender').setValue('Grandma');
    mockEvents['session-after-started']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Grandma');
    wrapper.destroy();
  });

  it('keeps an edited sender name on later session and auth events', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage();
    await wrapper.find('#constructor-sender').setValue('Grandma Sam');
    mockGetters['persistedCustomerData/firstName'] = 'Alex';
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Grandma Sam');
    mockGetters['user/isLoggedIn'] = false;
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Grandma Sam');
    wrapper.destroy();
  });

  it('keeps a typed name equal to the account name after login and logout', async () => {
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage();
    await wrapper.find('#constructor-sender').setValue('Sam Example');
    mockGetters['user/isLoggedIn'] = true;
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    mockGetters['user/isLoggedIn'] = false;
    mockEvents['user-after-logout']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Sam Example');
    wrapper.destroy();
  });

  it('fills a cleared sender field with the account name on the next login', async () => {
    mockGetters['user/isLoggedIn'] = true;
    mockGetters['persistedCustomerData/firstName'] = 'Sam';
    mockGetters['persistedCustomerData/lastName'] = 'Example';
    const wrapper = await renderPage();
    await wrapper.find('#constructor-sender').setValue('');
    mockGetters['persistedCustomerData/firstName'] = 'Alex';
    mockEvents['user-after-loggedin']();
    await Vue.nextTick();
    expect((wrapper.find('#constructor-sender').element as HTMLInputElement).value).toBe('Alex Example');
    wrapper.destroy();
  });
});
