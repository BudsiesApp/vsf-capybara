import { mount } from '@vue/test-utils';
import CartItem from 'core/modules/cart/types/CartItem';
import { makeBuilderChoices } from 'src/modules/gift-card/helpers/amasty-contract';
import { constructorBundleSkus } from 'src/modules/gift-card/helpers/constructor-labels';
import OCartItemsTable from './o-cart-items-table.vue';

jest.mock('@storefront-ui/vue', () => {
  const pass = (tag: string) => ({ render (h) { return h(tag, this.$slots.default); } });
  return {
    SfTable: pass('table'), SfTableHeading: pass('tr'), SfTableHeader: pass('th'), SfTableRow: pass('tr'),
    SfTableData: pass('td'), SfImage: { render: h => h('img') }, SfPrice: { render: h => h('span') }
  };
});
jest.mock('@storefront-ui/vue/src/utilities/mobile-observer', () => ({ mapMobileObserver: () => ({}) }));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: (value: string) => value }));
jest.mock('@vue-storefront/core/helpers', () => ({ onlineHelper: { isOnline: true } }));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({ getThumbnailForProduct: () => 'thumb.png' }));
jest.mock('@vue-storefront/core/modules/cart', () => ({ CART_ITEM_LOCALIZED_PRICE_DICTIONARY: 'cart/prices' }));
jest.mock('@vue-storefront/core/modules/cart/helpers/get-cart-item-key.function', () => ({
  __esModule: true, default: (item: any) => item.sku + (item.id || '')
}));
jest.mock('@vue-storefront/core/application-services', () => ({ useI18n: () => ({ t: (key: string, values = {}) => key.replace(/\{(\w+)\}/g, (_, name) => values[name]) }) }));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency/active' }));
jest.mock('src/modules/shared', () => ({
  PriceHelper: { formatProductPrice: () => ({ regular: '$1', special: '' }) }
}));
jest.mock('src/modules/customization-system', () => ({
  getCustomizationSystemThumbnail: () => undefined,
  CartItemConfiguration: { props: ['productOptions'], render (h) { return h('div', { class: 'regular-config' }, this.productOptions.map(option => `${option.label}: ${option.value}`)); } }
}));

const giftOptions = {
  am_giftcard_sender_name: 'Grandpa Joe',
  am_giftcard_recipient_name: 'Emma',
  am_giftcard_recipient_email: 'emma@example.com',
  am_giftcard_message: 'Merry Christmas',
  am_giftcard_date_delivery: '2026-12-25',
  am_giftcard_date_delivery_timezone: 'America/New_York'
};

const giftCard = (id: string, extension: Record<string, unknown>) => ({
  sku: 'am_gift_card',
  id,
  name: 'Gift Card',
  qty: 1,
  product_option: { extension_attributes: extension }
}) as unknown as CartItem;

const customOptionProduct = {
  sku: 'mug',
  name: 'Mug',
  qty: 2,
  custom_options: [{ title: 'Color' }],
  totals: { options: [{ label: 'Color', value: 'Red' }] }
} as unknown as CartItem;

function mountTable (cartItems: CartItem[]) {
  return mount(OCartItemsTable, {
    propsData: { cartItems },
    provide: { ImageHandlerService: {} },
    stubs: { SfTableHeading: true, SfTableHeader: true, SfTableRow: { render (h) { return h('tr', this.$slots.default); } }, SfTableData: { render (h) { return h('td', this.$slots.default); } } },
    mocks: {
      $t: (key: string) => key,
      $store: { getters: { 'cart/prices': {}, 'currency/active': { symbol: '$' } } }
    }
  });
}

describe('cart items table gift card details', () => {
  const choices = makeBuilderChoices(constructorBundleSkus.selfie, 1, ['sneak_peek'], 'US');
  const constructorCard = giftCard('1', { am_giftcard_options: giftOptions, budsies_gift_card_builder_choices: choices });
  const restoredCard = giftCard('1', {
    am_giftcard_options: { ...giftOptions, am_giftcard_date_delivery: '2026-12-25 12:00:00' },
    budsies_gift_card_builder_choices: { ...choices }
  });

  it('shows the same compact summary for a local and a Magento-restored card', () => {
    const local = mountTable([constructorCard]).text();
    const restored = mountTable([restoredCard]).text();

    expect(restored).toBe(local);
    expect(local).toContain('Emma');
    expect(local).toContain('emma@example.com');
    expect(local).toContain('Christmas morning (Dec 25, 2026)');
    expect(local).toContain('1 Selfie · shipping to the United States');
    ['Grandpa Joe', 'Merry Christmas', 'Sneak Peek'].forEach(text => expect(local).not.toContain(text));
  });

  it('shows an amount-only card without a Covers row', () => {
    const wrapper = mountTable([giftCard('2', { am_giftcard_options: { ...giftOptions, am_giftcard_date_delivery: undefined } })]);
    expect(wrapper.text()).toContain('Right after checkout');
    expect(wrapper.text()).not.toContain('Covers');
  });

  it('leaves other products with their regular options beside a gift card', () => {
    const wrapper = mountTable([constructorCard, customOptionProduct]);
    expect(wrapper.findAll('.regular-config')).toHaveLength(1);
    expect(wrapper.find('.regular-config').text()).toBe('Color: Red');
    expect(wrapper.findAll('.m-gift-card-details')).toHaveLength(1);
  });

  it('leaves the source item unchanged', () => {
    const before = JSON.stringify(constructorCard);
    mountTable([constructorCard]);
    expect(JSON.stringify(constructorCard)).toBe(before);
  });
});
