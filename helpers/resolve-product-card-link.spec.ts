import VueRouter from 'vue-router';

import { formatProductLink } from '@vue-storefront/core/modules/url/helpers';
import routes from 'theme/router';

import { resolveProductCardLink } from './resolve-product-card-link';

jest.mock('config', () => ({ seo: {} }));
jest.mock('@vue-storefront/core/app', () => ({ router: {} }));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ currentStoreView: jest.fn() }));
jest.mock('@vue-storefront/core/lib/router-manager', () => ({ RouterManager: {} }));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: {} }));
jest.mock('theme/helpers/use-product-form-layout', () => ({ LayoutType: {} }));

describe('resolveProductCardLink', () => {
  it('returns string links without invoking the router', () => {
    const resolveRoute = jest.fn();

    expect(resolveProductCardLink('/products/plushie', resolveRoute)).toBe('/products/plushie');
    expect(resolveRoute).not.toHaveBeenCalled();
  });

  it('uses the localized route full path when available', () => {
    const resolveRoute = jest.fn();

    expect(resolveProductCardLink({ fullPath: '/en/products/plushie' }, resolveRoute))
      .toBe('/en/products/plushie');
    expect(resolveRoute).not.toHaveBeenCalled();
  });

  it('converts localized route parameters before resolving the route', () => {
    const resolveRoute = jest.fn(() => '/products/42');

    expect(resolveProductCardLink({
      name: 'product',
      params: { id: 42 }
    }, resolveRoute)).toBe('/products/42');
    expect(resolveRoute).toHaveBeenCalledWith({
      path: undefined,
      name: 'product',
      hash: undefined,
      params: { id: '42' }
    });
  });

  it.each([
    [80, '/photo-pillows/create/?customization=front_design.example'],
    [114, '/custom-pet-photo-blankets/?customization=product_design.example'],
    [115, '/renaissance-blankets/?customization=product_design.example']
  ])('keeps the design of a product from category %i in the resolved address', (categoryId, href) => {
    const router = new VueRouter({ mode: 'history', routes: routes as any });
    const link = formatProductLink({ sku: 'example', slug: 'example', type_id: 'simple', category_ids: [categoryId] }, '');

    expect(resolveProductCardLink(link, route => router.resolve(route).href)).toBe(href);
  });
});
