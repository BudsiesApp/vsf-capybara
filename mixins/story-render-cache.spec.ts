import Vue from 'vue';
import { createRenderer } from 'vue-server-renderer';
import { bindCacheTags } from '@vue-storefront/core/cache-tags';

import StoryMixin from './story';

jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: { error: () => () => {} } }));
jest.mock('@vue-storefront/core/helpers', () => ({ isServer: true }));
jest.mock('src/modules/vsf-storyblok-module', () => ({}));

async function renderStory (dispatch: jest.Mock): Promise<string> {
  const Story = StoryMixin.extend({
    computed: { storyFullSlug: () => 'blocks/top' },
    render (h) { return h('div', [this.showStory ? 'story' : 'page without the story']); }
  });
  const stories = Vue.observable<Record<string, any>>({});
  const $store = {
    state: { storyblok: { stories } },
    dispatch: async (...args) => { Vue.set(stories, 'blocks/top', { story: await dispatch(...args) }); }
  };
  Object.assign(Story.prototype, { $store });
  return createRenderer().renderToString(new Story());
}

it('keeps the page without a failed story and excludes only that render from the cache', async () => {
  let tags = new Set<string>();
  bindCacheTags(tags);
  await expect(renderStory(jest.fn().mockRejectedValue(new Error('failed')))).resolves.toContain('page without the story');
  expect([...tags]).toEqual(['no-cache']);

  tags = new Set();
  bindCacheTags(tags);
  await expect(renderStory(jest.fn().mockResolvedValue({ content: {} }))).resolves.toContain('>story<');
  expect(tags.size).toBe(0);
});
