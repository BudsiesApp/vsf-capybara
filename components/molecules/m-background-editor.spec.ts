import { mount } from '@vue/test-utils';
import Vue from 'vue';

import MBackgroundEditor from './m-background-editor.vue';

let mockFits: { url: string, finish: () => void, fail: () => void }[] = [];

jest.mock('croppie/croppie.css', () => ({}));
jest.mock('exif-js', () => ({}));
jest.mock('@storefront-ui/vue', () => ({ SfIcon: { render: h => h('i') } }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));
jest.mock('vue-no-ssr', () => ({ render (h) { return h('div', this.$slots.default); } }));
jest.mock('vue-croppie', () => ({
  VueCroppieComponent: {
    data: () => ({ image: '' }),
    methods: {
      // As in Croppie, a finished fit replaces the image whether or not a newer one has started
      bind ({ url }) {
        return new Promise<void>((resolve, reject) => {
          mockFits.push({
            url,
            finish: () => { this.image = `${url} ${this.$el.parentElement.parentElement.style.width}`; resolve(); },
            fail: () => reject(new Error('photo failed'))
          });
        });
      },
      result () { return Promise.resolve(this.image); }
    },
    render: h => h('div')
  }
}));

async function settle () {
  for (let i = 0; i < 10; i++) await Vue.nextTick();
}

function mountEditor () {
  mockFits = [];
  const wrapper = mount(MBackgroundEditor as any, { provide: { WindowObject: window } });
  return { wrapper, editor: wrapper.vm as any };
}

it.each(['finish', 'fail'] as const)('offers only the latest photo and area when the first fit ends with %s', async (outcome) => {
  const { wrapper, editor } = mountEditor();
  const first = editor.setBackgroundImage('first.jpg');
  editor.setBackgroundImage('second.jpg');
  await wrapper.setProps({ backgroundOffsetSettings: { size: '30', position: 'right' } });
  expect(mockFits.map(({ url }) => url)).toEqual(['first.jpg']);

  mockFits[0][outcome]();
  await settle();
  expect(editor.isFitting).toBe(true);
  expect(await editor.getCroppedBackground()).toBeUndefined();
  expect(wrapper.emitted('background-image-assigned')).toBeUndefined();

  mockFits[1].finish();
  await first;
  expect(mockFits).toHaveLength(2);
  expect(editor.isFitting).toBe(false);
  expect(await editor.getCroppedBackground()).toBe('second.jpg 70%');
  expect(wrapper.emitted('background-image-assigned')).toHaveLength(1);
  wrapper.destroy();
});

it('does not offer the earlier photo after the latest one fails', async () => {
  const { wrapper, editor } = mountEditor();
  const first = editor.setBackgroundImage('first.jpg');
  mockFits[0].finish();
  await first;
  expect(await editor.getCroppedBackground()).toBe('first.jpg 100%');

  const second = editor.setBackgroundImage('second.jpg');
  mockFits[1].fail();
  await expect(second).rejects.toThrow('photo failed');
  expect(editor.isFitting).toBe(false);
  expect(await editor.getCroppedBackground()).toBeUndefined();
  wrapper.destroy();
});
