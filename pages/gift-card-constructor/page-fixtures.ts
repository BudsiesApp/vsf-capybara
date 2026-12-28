import { mount } from '@vue/test-utils';
import Vue from 'vue';
import VueI18n from 'vue-i18n';
import {
  chooseRadio,
  fillNames,
  flush,
  mockI18n,
  useTranslator
} from 'src/modules/gift-card/test/unit/constructor/constructor-fixtures';
import GiftCardConstructor from '../GiftCardConstructor.vue';

export * from 'src/modules/gift-card/test/unit/constructor/constructor-fixtures';

jest.mock('theme/components/storyblok/Reviews.vue', () => ({
  name: 'StoryblokReviews',
  props: ['item'],
  render (this: any, h: any) {
    return h('div', { attrs: { 'data-fera-widget': this.item.widget } });
  }
}));

Vue.use(VueI18n);
Vue.component('RouterLink', { props: ['to'], render (this: any, h: any) { return h('a', { attrs: { href: this.to } }, this.$slots.default); } });
const messages = Object.fromEntries(require('csv-parse/sync').parse(
  require('fs').readFileSync(require('path').join(__dirname, '../../resource/i18n/en-US.csv'), 'utf8'),
  { skip_empty_lines: true }
));
export const themeI18n = new VueI18n({ locale: 'en-US', messages: { 'en-US': messages } });
useTranslator((key, vars) => themeI18n.t(key, vars as any) as string);

export async function renderPage () {
  const wrapper = mount(GiftCardConstructor, {
    i18n: themeI18n,
    stubs: { RouterLink: { props: ['to'], render (this: any, h: any) { return h('a', { attrs: { href: this.to } }, this.$slots.default); } } },
    mocks: { $t: (key: string, vars: any = {}) => mockI18n.t(key, vars) }
  });
  await Vue.nextTick();
  await Vue.nextTick();
  return wrapper;
}

/** Opens Amount with both names entered. */
export async function renderAmountPage () {
  const wrapper = await renderPage();
  await fillNames(wrapper);
  await wrapper.find('[data-next]').trigger('click');
  await flush();
  await Vue.nextTick();
  return wrapper;
}

/** The store's first product, taken from its configuration, so every selling theme shares this fixture. */
export const firstProductId = (wrapper: ReturnType<typeof mount>): string =>
  (wrapper.findComponent({ name: 'GiftCardConstructor' }).vm as any).config.products[0].id;

export async function renderProductPage () {
  const wrapper = await renderAmountPage();
  await chooseRadio(wrapper, 'product', firstProductId(wrapper));
  return wrapper;
}
