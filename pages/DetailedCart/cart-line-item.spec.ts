import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import CartItem from 'core/modules/cart/types/CartItem';
import { makeBuilderChoices } from 'src/modules/gift-card/helpers/amasty-contract';
import { constructorBundleSkus } from 'src/modules/gift-card/helpers/constructor-labels';
import CartLineItem from './cart-line-item.vue';

const mockStore = {
  getters: {
    'cart/prices': { gift: { regular: 100 }, mug: { regular: 20 } },
    'cart/isSyncing': false,
    'currency/active': { symbol: '$' }
  },
  dispatch: jest.fn(),
  commit: jest.fn()
};

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => mockStore,
  useRouter: () => ({ push: jest.fn() }),
  useI18n: () => ({ t: (key: string, values = {}) => key.replace(/\{(\w+)\}/g, (_, name) => values[name]) })
}));
jest.mock('@storefront-ui/vue', () => ({
  SfImage: { render: h => h('img') },
  SfPrice: { render: h => h('span') },
  SfButton: { render (h) { return h('button', this.$slots.default); } }
}));
jest.mock('@vue-storefront/core/modules/cart/helpers', () => ({ getThumbnailForProduct: () => 'thumb.png' }));
jest.mock('@vue-storefront/core/modules/cart', () => ({
  CART_ITEM_LOCALIZED_PRICE_DICTIONARY: 'cart/prices',
  IS_CART_SYNCING: 'cart/isSyncing'
}));
jest.mock('@vue-storefront/core/modules/cart/store/mutation-types', () => ({ CART_UPD_ITEM: 'upd' }));
jest.mock('@vue-storefront/core/modules/cart/helpers/get-cart-item-key.function', () => ({ __esModule: true, default: (item: any) => item.id }));
jest.mock('@vue-storefront/core/helpers', () => ({ onlineHelper: { isOnline: true } }));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency/active' }));
jest.mock('src/modules/customization-system', () => ({
  CartItemShipmentPromise: { render: h => h('span') },
  getCustomizationSystemThumbnail: () => undefined
}));
jest.mock('src/modules/file-storage', () => ({}));
jest.mock('src/modules/shared', () => ({
  normalizeProductPurchaseFlow: (flow: unknown) => flow,
  ProductPurchaseFlow: {},
  PriceHelper: { formatProductPrice: () => ({ regular: '$1', special: '' }) }
}));
const mockGetProductMaxSaleQuantity = jest.fn(() => 1);
jest.mock('theme/helpers/get-product-max-sale-quantity.function', () => ({ getProductMaxSaleQuantity: () => mockGetProductMaxSaleQuantity() }));
jest.mock('theme/helpers/use-cart-item-removable-options', () => ({
  useCartItemRemovableOptions: () => ({
    initialCustomizationState: ref([]), removableOptions: ref([]), removedOptions: ref([]),
    removeOption: jest.fn(), restoreOption: jest.fn()
  })
}));
jest.mock('theme/helpers/use-cart-item-configuration', () => ({
  useCartItemConfiguration: () => ({
    customizationGroups: ref([]), hasCustomizableProperties: ref(false), plushieName: ref(''), selectionsCount: ref(0)
  })
}));
jest.mock('theme/components/atoms/a-custom-product-quantity.vue', () => ({ render: h => h('span', { class: 'quantity-selector' }) }));
jest.mock('theme/components/molecules/m-cart-line-coupon-offer.vue', () => ({ render: h => h('span') }));
jest.mock('theme/components/molecules/m-expandable-section.vue', () => ({
  render (h) { return h('div', { class: 'expandable-section' }, this.$slots.default); }
}));
jest.mock('./cart-item-configuration-extended.vue', () => ({
  props: ['productOptions'],
  render (h) { return h('div', { class: 'fallback-options' }, this.productOptions.map(option => `${option.label}: ${option.value}`)); }
}));

const giftCard = {
  id: 'gift',
  sku: 'am_gift_card',
  name: 'Gift Card',
  qty: 1,
  product_option: {
    extension_attributes: {
      am_giftcard_options: {
        am_giftcard_sender_name: 'Grandpa Joe',
        am_giftcard_recipient_name: 'Emma',
        am_giftcard_recipient_email: 'emma@example.com',
        am_giftcard_message: 'Merry Christmas',
        am_giftcard_date_delivery: '2027-01-02',
        am_giftcard_date_delivery_timezone: 'America/New_York'
      },
      budsies_gift_card_builder_choices: makeBuilderChoices(constructorBundleSkus.budsie, 2, ['faux_furs', 'sneak_peek'], 'CA')
    }
  }
} as unknown as CartItem;

const mug = {
  id: 'mug',
  sku: 'mug',
  name: 'Mug',
  qty: 1,
  custom_options: [{ title: 'Color' }],
  totals: { options: [{ label: 'Color', value: 'Red' }] }
} as unknown as CartItem;

const mountLine = (product: CartItem) => mount(CartLineItem, {
  propsData: { product },
  provide: { ImageHandlerService: {} },
  mocks: { $t: (key: string) => key }
});

describe('cart line item gift card details', () => {
  it('shows every cart detail immediately, outside the collapsed customizations section', () => {
    const wrapper = mountLine(giftCard);
    const details = wrapper.find('.m-gift-card-details');

    expect(details.exists()).toBe(true);
    expect(details.element.closest('.expandable-section')).toBeNull();
    ['Emma', 'emma@example.com', 'Grandpa Joe', 'Merry Christmas', 'Scheduled for Jan 2, 2027',
      '2 Budsies · shipping to Canada', 'Faux Fur Fabrics', 'Sneak Peek + Design Guarantee']
      .forEach(text => expect(details.text()).toContain(text));
    expect(wrapper.find('._quantity').text()).toContain('1');
  });

  it('leaves a customized or custom-option product on its regular configuration path', () => {
    const wrapper = mountLine(mug);

    expect(wrapper.find('.m-gift-card-details').exists()).toBe(false);
    expect(wrapper.find('.fallback-options').text()).toBe('Color: Red');
  });
});

describe('cart line item quantity', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockGetProductMaxSaleQuantity.mockReturnValue(10);
  });

  afterEach(() => {
    jest.useRealTimers();
    mockGetProductMaxSaleQuantity.mockReturnValue(1);
    Object.assign(mockStore.getters, { 'cart/isSyncing': false, 'cart/isCartSyncEnabled': undefined });
  });

  it('requests a synchronization of a changed quantity while another one is running', () => {
    Object.assign(mockStore.getters, { 'cart/isSyncing': true, 'cart/isCartSyncEnabled': true });
    const wrapper = mountLine(mug);

    (wrapper.find('.quantity-selector').element as any).__vue__.$emit('input', 3);
    expect(mockStore.commit).toHaveBeenCalledWith('cart/upd', { product: mug, qty: 3 });
    expect(mockStore.dispatch).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1000);
    expect(mockStore.dispatch).toHaveBeenCalledTimes(1);
    expect(mockStore.dispatch).toHaveBeenCalledWith('cart/sync', { forceClientState: true });
  });
});
