import Page from './CustomizableProduct.vue';

jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false, once: (fn) => fn }));
jest.mock('src/modules/budsies', () => ({ ProductStructuredData: {} }));
jest.mock('src/modules/shared', () => ({ emitPageRenderedEvent: jest.fn(), getCanonicalUrl: jest.fn() }));
jest.mock('theme/helpers/use-existing-cart-item', () => ({ useExistingCartItem: jest.fn() }));
jest.mock('theme/helpers/use-product-page', () => ({ useProductPage: jest.fn() }));
jest.mock('theme/components/customization-system/forms/placeholders/form-with-images-gallery-placeholder.vue', () => ({}));
jest.mock('theme/components/customization-system/forms/placeholders/vertical-steps-form-placeholder.vue', () => ({}));
jest.mock('theme/components/customization-system/forms/placeholders/phrase-pillow-form-placeholder.vue', () => ({}));

jest.mock('@vue-storefront/core/application-services', () => ({ useRoute: jest.fn() }));
jest.mock('@vue-storefront/core/request-services', () => ({ useRequestServices: jest.fn() }));
jest.mock('@vue-storefront/core/modules/catalog/store/product/mutation-types', () => ({ PRODUCT_UNSET_CURRENT: 'UNSET' }));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: (value) => value }));


it('clears the product when leaving the page', () => {
  const vm = { $store: { commit: jest.fn() }, isLeavePage: false };
  const next = jest.fn();
  (Page as any).beforeRouteLeave.call(vm, {}, {}, next);
  expect(vm.$store.commit).toHaveBeenCalledWith('product/UNSET');
  expect(next).toHaveBeenCalled();
});

it('restores a cleared product when the page is reused', () => {
  const vm = { restoreProduct: jest.fn() };
  const next = jest.fn();
  (Page as any).beforeRouteUpdate.call(vm, {}, {}, next);
  expect(next).toHaveBeenCalled();
  expect(vm.restoreProduct).toHaveBeenCalled();
});
