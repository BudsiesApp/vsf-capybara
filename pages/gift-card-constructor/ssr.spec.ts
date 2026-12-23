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
  fillNames,
  firstProductId,
  flush,
  renderPage,
  renderProductPage,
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

  it('serves the constructor at the gift cards route', async () => {
    const route = routes.find(item => item.name === 'gift-cards');
    expect(route).toMatchObject({ path: '/giftcards/', component: expect.any(Function) });
    expect((await route.component()).default).toBe(GiftCardConstructor);
  });

  it('redirects the Creativity Kit route to gift cards and keeps the query', () => {
    const route = routes.find(item => item.path === '/gift-box/');
    const query = { utm_source: 'newsletter' };
    expect(route.redirect({ query })).toEqual({ name: 'gift-cards', query });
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
      await fillNames(wrapper);
      await wrapper.find('[data-next]').trigger('click');
      await flush();
      assertValidContainers();
      await chooseRadio(wrapper, 'product', firstProductId(wrapper));
      await wrapper.find('input[name=constructor-upgrades]').setChecked();
      assertValidContainers();
      await wrapper.find('[data-bar-action]').trigger('click');
      await flush();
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
      const moduleComponents = require('path').join(__dirname, '../../../../modules/gift-card/components/constructor');
      const sourceFile = {
        GiftCardConstructorPage: require('path').join(__dirname, '../GiftCardConstructor.vue'),
        GiftCardConstructor: require('path').join(moduleComponents, 'ConstructorPage.vue')
      }[options.name as string] || [
        require('path').join(__dirname, '../../components/gift-card-constructor', `${options.name}.vue`),
        require('path').join(moduleComponents, `${options.name}.vue`)
      ].find(file => require('fs').existsSync(file));
      if (sourceFile && require('fs').existsSync(sourceFile)) {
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
      const probe = mount(GiftCardConstructor, { i18n: mockI18n, mocks: { $t: (key: string) => key } });
      const config = (probe.findComponent({ name: 'GiftCardConstructor' }).vm as any).config;
      probe.destroy();
      mockDispatch.mockClear();
      for (const section of ['gift-cards-hero', 'gift-cards-how-it-works', 'gift-cards-reviews', 'gift-cards-faq']) {
        expect(html).toContain(section);
      }
      expect(html).toContain('How it works');
      expect(html).toContain('Gift card questions');
      for (const text of [config.copy.stepOneTitle, 'Recipient name', 'Your name', 'Choose a design', 'How to print your card']) {
        expect(html).toContain(text);
      }
      expect(html.includes('Show memorial-friendly designs first')).toBe(config.memorialEnabled);
      // Products belong to Amount, so no product name is on the first step.
      for (const product of config.products) expect(html).not.toContain(`value="${product.id}"`);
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
      expect(serverPage.querySelectorAll('input[name=design]').length).toBeGreaterThan(0);
      const serverRoot = serverPage.firstElementChild as HTMLElement;
      const serverPreview = serverRoot.querySelector('.constructor-preview-panel ._viewport') as HTMLElement;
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

});
