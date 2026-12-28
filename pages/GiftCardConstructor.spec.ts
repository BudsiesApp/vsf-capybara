import { bindCacheTags } from '@vue-storefront/core/cache-tags';
import { loadConstructorProducts } from 'src/modules/gift-card/helpers/load-constructor-products';

import GiftCardConstructor from './GiftCardConstructor.vue';

jest.mock('@vue-storefront/core/filters', () => ({}));
jest.mock('src/modules/gift-card/components/constructor/ConstructorPage.vue', () => ({}));
jest.mock('src/modules/gift-card/helpers/budsies-constructor-config', () => ({}));
jest.mock('src/modules/gift-card/helpers/petsies-constructor-config', () => ({}));
jest.mock('src/modules/gift-card/helpers/constructor-labels', () => ({}));
jest.mock('src/modules/gift-card/helpers/load-constructor-products', () => ({ loadConstructorProducts: jest.fn() }));
jest.mock('theme/components/gift-card-constructor/GiftCardsHero.vue', () => ({}));
jest.mock('theme/components/gift-card-constructor/GiftCardsHowItWorks.vue', () => ({}));
jest.mock('theme/components/gift-card-constructor/GiftCardsReviews.vue', () => ({}));
jest.mock('theme/components/gift-card-constructor/GiftCardsFaq.vue', () => ({}));

it('excludes only a page without gift card options from the cache', async () => {
  const loadPage = () => (GiftCardConstructor as any).asyncData({ store: {} });
  let tags = new Set<string>();
  bindCacheTags(tags);
  jest.mocked(loadConstructorProducts).mockRejectedValueOnce(new Error('failed'));
  await expect(loadPage()).resolves.toBeUndefined();
  expect([...tags]).toEqual(['no-cache']);

  tags = new Set();
  bindCacheTags(tags);
  await loadPage();
  expect(tags.size).toBe(0);
});
