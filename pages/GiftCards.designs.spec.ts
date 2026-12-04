import GiftCards from './GiftCards.vue';

jest.mock('@storefront-ui/vue', () => ({ SfModal: {} }));
jest.mock('@vue-storefront/core/helpers', () => ({}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({}));
jest.mock('@vue-storefront/core/lib/logger', () => ({ Logger: {} }));
jest.mock('@vue-storefront/i18n', () => ({ t: (key: string) => key }));
jest.mock('@vue-storefront/core/filters', () => ({}));
jest.mock('src/modules/gift-card/components/GiftCardTemplate.vue', () => ({}));
jest.mock('theme/components/organisms/o-gift-card-order-form.vue', () => ({}));
jest.mock('theme/components/molecules/m-product-description-story.vue', () => ({}));
jest.mock('src/modules/vsf-storyblok-module', () => ({}));
jest.mock('src/modules/file-storage', () => ({}));
jest.mock('src/modules/shared', () => ({}));
jest.mock('src/modules/gift-card', () => ({ AMASTY_GIFT_CARD_SKU: 'am_gift_card', AmGiftCardType: {}, GiftCardTemplateSize: {} }));
jest.mock('src/modules/budsies', () => ({}));
jest.mock('src/modules/persisted-customer-data', () => ({}));

describe('legacy gift card designs', () => {
  it('only maps previously offered assigned Amasty image IDs', () => {
    const product = { gift_card_images_data: [4, 6, 7, 8, 9, 10, 100].map(id => ({ id, title: `Card ${id}`, image_path: `${id}.png` })) };
    const methods = (GiftCards as any).options.methods;
    expect(methods.getGiftCardTemplatesFromProduct(product).map(item => item.id)).toEqual([4, 6, 7, 8, 9]);
  });
});
