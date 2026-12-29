import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';

import OProductCard from './o-product-card.vue';

// Jest does not transform these Storefront UI files, so compile the real price, badge and card here.
jest.mock('@storefront-ui/vue', () => {
  const { transformSync } = require('@babel/core');
  const { compileToFunctions, parseComponent } = require('vue-template-compiler');
  const stub = { render (h) { return h('div', this.$slots.default); } };

  const load = (path: string, components = {}) => {
    const file = require.resolve(`@storefront-ui/vue/src/components/${path}.vue`);
    const { template, script } = parseComponent(require('fs').readFileSync(file, 'utf8'));
    const { code } = transformSync(script.content, {
      babelrc: false,
      configFile: false,
      plugins: ['@babel/plugin-transform-modules-commonjs']
    });
    const exports = {} as any;
    const loadDependency = (name: string) => name.endsWith('.vue')
      ? { __esModule: true, default: components[name.split('/').pop().replace('.vue', '')] || stub }
      : { colorsValues: [], focus: {} };
    new Function('require', 'exports', code)(loadDependency, exports);
    return { ...exports.default, ...compileToFunctions(template.content) };
  };

  const SfBadge = load('atoms/SfBadge/SfBadge');
  const SfPrice = load('atoms/SfPrice/SfPrice');
  return { SfBadge, SfPrice, SfProductCard: load('organisms/SfProductCard/SfProductCard', { SfBadge, SfPrice }) };
});
jest.mock('config', () => ({ products: { showRating: false } }));
jest.mock('src/modules/budsies/components/BaseImage.vue', () => ({
  __esModule: true, default: { render: h => h('img') }
}));
jest.mock('theme/components/atoms/a-added-to-cart.vue', () => ({
  __esModule: true, default: { render: h => h('div', 'Added to cart') }
}));

const fullPrice = { discount: '', price: { regular: '$100', special: '' } };
const discountedPrice = { discount: '-20%', price: { regular: '$100', special: '$80' } };

const createCard = (prices: typeof fullPrice, props = {}) => new Vue({
  render: h => h(OProductCard, {
    props: { product: { id: 1, title: 'Pillow', image: '', link: '/pillow', ...prices }, wishlistIcon: false, ...props }
  })
});

const visibleTexts = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('.sf-badge, .sf-price > *'))
  .filter(element => element.style.display !== 'none')
  .map(element => [element.className, element.textContent.trim()]);

const discountedTexts = [
  ['sf-badge sf-product-card__badge', '-20%'],
  ['sf-price__old', '$100'],
  ['sf-price__special', '$80']
];
const fullPriceTexts = [['sf-price__regular', '$100']];

describe('Product card price', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['added', fullPrice, discountedPrice, discountedTexts],
    ['removed', discountedPrice, fullPrice, fullPriceTexts]
  ])('keeps the server markup when a discount was %s before hydration', async (_, server, browser, expected) => {
    const error = jest.spyOn(console, 'error').mockImplementation();
    const warn = jest.spyOn(console, 'warn').mockImplementation();
    const container = document.createElement('div');
    container.innerHTML = await createRenderer().renderToString(createCard(server));
    const root = container.firstElementChild;
    const serverElements = Array.from(root.querySelectorAll('*'));

    const client = createCard(browser).$mount(root);

    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.firstElementChild).toBe(root);
    const hydratedElements = Array.from(root.querySelectorAll('*'));
    expect(hydratedElements).toHaveLength(serverElements.length);
    serverElements.forEach((element, index) => expect(hydratedElements[index]).toBe(element));
    expect(visibleTexts(root)).toEqual(expected);
    client.$destroy();
  });

  it('shows the added to cart label instead of the price', () => {
    const card = createCard(discountedPrice, { isAddedToCart: true }).$mount();

    expect(card.$el.textContent).toContain('Added to cart');
    expect(card.$el.querySelector('.sf-price')).toBeNull();
    card.$destroy();
  });
});
