import { mount } from '@vue/test-utils';
import Card from './production-time-option-card.vue';

jest.mock('../../assets/rush-upgrades/rush.svg', () => 'rush');
jest.mock('../../assets/rush-upgrades/standard.svg', () => 'standard');
jest.mock('../../assets/rush-upgrades/super-rush.svg', () => 'super-rush');
jest.mock('@storefront-ui/vue', () => ({ SfIcon: { render: h => h('span') } }));
jest.mock('@vue-storefront/core/helpers', () => ({
  PriceHelper: { getFinalPrice: price => price.special ?? price.regular, formatPrice: (price, symbol) => `${symbol}${price}` }
}));
jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: () => ({ getters: { 'currency/getActiveCurrency': { symbol: '$' } } }),
  useI18n: () => ({ t: (key, args = {}) => key.replace(/\{(\w+)\}/g, (_, name) => args[name]) })
}));
jest.mock('src/modules/currency', () => ({ GET_ACTIVE_CURRENCY: 'currency/getActiveCurrency' }));

describe('production time card', () => {
  const propsData = {
    optionName: 'Regular Rush', optionValueSku: 'basic_rush',
    price: { regular: 79, special: null }, turnaroundTime: 42, slotsLeft: Infinity
  };

  it.each([[0, 'Sold out'], [1, 'Only 1 slot left'], [3, 'Only 3 slots left'], [Infinity, 'Always Available']])(
    'renders regular wording for %s slots', (slotsLeft, wording) => {
      const wrapper = mount(Card, { propsData: { ...propsData, slotsLeft }, stubs: ['SfIcon'] });
      expect(wrapper.text()).toContain('6 Week Regular Rush');
      expect(wrapper.text()).toContain('Ships ');
      expect(wrapper.text()).toContain(wording);
      expect(wrapper.text()).toContain('79');
      wrapper.destroy();
    }
  );

  it('keeps the Holiday promise while showing sold out', () => {
    const wrapper = mount(Card, { propsData: { ...propsData, optionName: 'Holiday Rush Delivery', isHolidayPeriod: true, isInTimeForChristmas: true, slotsLeft: 0, isDisabled: true }, stubs: ['SfIcon'] });
    expect(wrapper.text()).toContain('Holiday Rush Delivery');
    expect(wrapper.text()).toContain('In time for Christmas');
    expect(wrapper.text()).toContain('Sold out');
    expect(wrapper.text()).not.toContain('holiday spots');
    expect(wrapper.classes()).toContain('-disabled');
    wrapper.destroy();
  });
});
