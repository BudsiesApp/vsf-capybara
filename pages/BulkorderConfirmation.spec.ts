import { mount } from '@vue/test-utils';
import { CreateElement, VNode } from 'vue';

import BulkorderConfirmation from './BulkorderConfirmation.vue';

jest.mock('@storefront-ui/vue', () => ({
  SfHeading: {
    props: ['title'],
    render (this: { title: string }, h: CreateElement) {
      return h('h1', this.title);
    }
  }
}));

const RouterLinkStub = {
  props: ['to'],
  render (this: { to: string, $slots: { default: VNode[] | undefined } }, h: CreateElement) {
    return h('a', { attrs: { href: this.to } }, this.$slots.default);
  }
};

describe('BulkorderConfirmation', () => {
  it('confirms the quote request without promoting the blog', () => {
    const wrapper = mount(BulkorderConfirmation, {
      mocks: { $t: (key: string) => key },
      stubs: { RouterLink: RouterLinkStub }
    });
    const text = wrapper.text();

    expect(wrapper.find('h1').text()).toBe('Custom Quote Request Received');
    expect(text).toContain('we\'ll email you your quote within 1-3 business days.');
    expect(wrapper.find('a[href="/blog/"]').exists()).toBe(false);
    expect(text).not.toContain('You can also check out');
    expect(text).not.toContain('our fun blog');
    expect(text).not.toContain('while you wait!');
  });
});
