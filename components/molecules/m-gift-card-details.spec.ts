import { mount } from '@vue/test-utils';
import { makeBuilderChoices } from 'src/modules/gift-card/helpers/amasty-contract';
import { GiftCardBuilderChoices } from 'src/modules/gift-card/types/GiftCardBuilderChoices';
import { constructorBundleSkus } from 'src/modules/gift-card/helpers/constructor-labels';
import { getGiftCardDetails } from 'src/modules/gift-card/helpers/gift-card-details';
import { AmGiftCardType } from 'src/modules/gift-card/types/AmGiftCard.type';
import MGiftCardDetails from './m-gift-card-details.vue';

let translations: Record<string, string> = {};
const t = (key: string, values: Record<string, string | number> = {}) =>
  (translations[key] || key).replace(/\{(\w+)\}/g, (_, name) => String(values[name]));

jest.mock('@vue-storefront/core/application-services', () => ({
  useI18n: () => ({ t: (key, values) => (global as any).__t(key, values) })
}));

(global as any).__t = t;

const options = {
  am_giftcard_image: 4,
  am_giftcard_amount: 0,
  am_giftcard_amount_custom: 100,
  am_giftcard_sender_name: 'Grandpa Joe',
  am_giftcard_recipient_name: 'Emma',
  am_giftcard_recipient_email: 'emma@example.com',
  am_giftcard_message: 'Merry Christmas',
  am_giftcard_type: AmGiftCardType.VIRTUAL
};

const longMessage = `${'Dear Emma, wishing you the happiest holidays. '.repeat(3)}Love, Joe`;

function render (overrides = {}, mode: 'cart' | 'checkout' = 'cart', choices?: GiftCardBuilderChoices) {
  return mount(MGiftCardDetails, {
    propsData: { details: getGiftCardDetails({ ...options, ...overrides }, choices), mode },
    mocks: { $t: t }
  });
}

const budsies = makeBuilderChoices(constructorBundleSkus.budsie, 2, ['faux_furs', 'sneak_peek'], 'CA');

describe('gift card details', () => {
  beforeEach(() => { translations = {}; });

  it('shows the cart fields with a short message whole and no control', () => {
    const wrapper = render();
    expect(wrapper.text()).toContain('To');
    expect(wrapper.text()).toContain('Emma');
    expect(wrapper.text()).toContain('emma@example.com');
    expect(wrapper.text()).toContain('Grandpa Joe');
    expect(wrapper.text()).toContain('Merry Christmas');
    expect(wrapper.text()).toContain('Right after checkout');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Covers');
  });

  it('omits an empty message row', () => {
    const wrapper = render({ am_giftcard_message: '' });
    expect(wrapper.text()).not.toContain('Message');
  });

  it('keeps sender, message and upgrades out of checkout and has no message control', () => {
    const wrapper = render({ am_giftcard_message: longMessage }, 'checkout', budsies);
    expect(wrapper.text()).toContain('Emma');
    expect(wrapper.text()).toContain('emma@example.com');
    expect(wrapper.text()).toContain('2 Budsies · shipping to Canada');
    expect(wrapper.text()).not.toContain('Grandpa Joe');
    expect(wrapper.text()).not.toContain('Dear Emma');
    expect(wrapper.text()).not.toContain('Faux Fur');
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('shows coverage with named upgrades in the cart and none for an amount-only card', () => {
    const wrapper = render({}, 'cart', budsies);
    expect(wrapper.text()).toContain('2 Budsies · shipping to Canada');
    expect(wrapper.findAll('li').wrappers.map(item => item.text())).toEqual(['Faux Fur Fabrics', 'Sneak Peek + Design Guarantee']);
    expect(wrapper.text()).not.toContain('CustomBudsie1_bundle');
  });

  describe('restored Budsies estimates', () => {
    it.each(['cart', 'checkout'] as const)('keeps the quantity and product without a shipping phrase when excluded in %s', (mode) => {
      const wrapper = render({}, mode, { ...budsies, email_to: 'buyer', include_shipping_and_tax: false });
      expect(wrapper.text()).toContain('2 Budsies');
      expect(wrapper.text()).not.toContain('shipping to');
      expect(wrapper.text()).not.toContain('Canada');
      expect(wrapper.text()).not.toContain('·');
      expect(wrapper.findAll('li').length).toBe(mode === 'cart' ? 2 : 0);
    });

    it('keeps the shipping phrase for included and older estimates', () => {
      for (const choices of [{ ...budsies, email_to: 'recipient', include_shipping_and_tax: true }, budsies] as GiftCardBuilderChoices[]) {
        for (const mode of ['cart', 'checkout'] as const) {
          expect(render({}, mode, choices).text()).toContain('2 Budsies · shipping to Canada');
        }
      }
    });

    it('shows no Covers row for a card with only the email choice', () => {
      for (const mode of ['cart', 'checkout'] as const) {
        expect(render({}, mode, { email_to: 'buyer' }).text()).not.toContain('Covers');
      }
    });
  });

  it.each([
    [{ am_giftcard_date_delivery: '2026-12-25', am_giftcard_date_delivery_timezone: 'America/New_York' }, 'Christmas morning (Dec 25, 2026)'],
    [{ am_giftcard_date_delivery: '2027-01-02', am_giftcard_date_delivery_timezone: 'America/New_York' }, 'Scheduled for Jan 2, 2027'],
    [{}, 'Right after checkout']
  ])('words delivery for %j', (overrides, expected) => {
    expect(render(overrides).text()).toContain(expected);
  });

  it('adds the muted saved zone name to scheduled delivery only', () => {
    const scheduled = render({ am_giftcard_date_delivery: '2027-01-02', am_giftcard_date_delivery_timezone: 'America/Los_Angeles' });
    expect(scheduled.find('._zone').text()).toBe('· Pacific Time');
    expect(render().find('._zone').exists()).toBe(false);
  });

  it('uses available translations for labels and coverage wording but not personal input', () => {
    translations = {
      To: 'Para', From: 'De', Delivery: 'Entrega', Covers: 'Cubre', Message: 'Mensaje', Budsies: 'Budsies ES',
      '{quantity} {plush}': '{quantity} {plush}', 'shipping to {country}': 'envío a {country}',
      'Right after checkout': 'Justo después de pagar', 'Faux Fur Fabrics': 'Telas de pelo sintético', Canada: 'Canadá', 'the United States': 'los Estados Unidos',
      Emma: 'TRANSLATED'
    };
    const wrapper = render({}, 'cart', budsies);
    const text = wrapper.text();
    ['Para', 'De', 'Entrega', 'Cubre', 'Mensaje', 'Justo después de pagar', '2 Budsies ES · envío a Canadá', 'Telas de pelo sintético']
      .forEach(label => expect(text).toContain(label));
    expect(text).toContain('Emma');
    expect(text).not.toContain('TRANSLATED');
    expect(render({}, 'checkout', makeBuilderChoices(constructorBundleSkus.selfie, 1, [], 'US')).text())
      .toContain('1 Selfie · envío a los Estados Unidos');
  });

  it('omits the whole Delivery row for a physical card in cart and checkout and keeps the rest', () => {
    const overrides = { am_giftcard_type: AmGiftCardType.PHYSICAL, am_giftcard_message: longMessage };
    const cart = render(overrides);
    const checkout = render(overrides, 'checkout');

    expect(cart.text()).not.toContain('Delivery');
    expect(cart.text()).not.toContain('Right after checkout');
    expect(cart.find('._zone').exists()).toBe(false);
    expect(cart.text()).toContain('Grandpa Joe');
    expect(cart.find('button').text()).toBe('Show more');
    expect(checkout.text()).not.toContain('Delivery');
    expect(checkout.text()).toContain('emma@example.com');
    expect(render().text()).toContain('Delivery');
  });

  describe('long message', () => {
    it('starts as a collapsed preview and expands, then collapses', async () => {
      const wrapper = render({ am_giftcard_message: longMessage });
      const message = () => wrapper.find('._message');
      const toggle = () => wrapper.find('button');

      expect(message().text()).toContain('…');
      expect(message().text()).not.toContain('Love, Joe');
      expect(toggle().text()).toBe('Show more');
      expect(toggle().attributes('aria-expanded')).toBe('false');
      expect(toggle().element.tagName).toBe('BUTTON');
      expect(toggle().attributes('type')).toBe('button');

      await toggle().trigger('click');
      expect(message().text()).toContain('Love, Joe');
      expect(message().classes()).toContain('-expanded');
      expect(toggle().text()).toBe('Show less');
      expect(toggle().attributes('aria-expanded')).toBe('true');

      await toggle().trigger('click');
      expect(message().text()).not.toContain('Love, Joe');
      expect(toggle().attributes('aria-expanded')).toBe('false');
    });

    it('shows the full multiline message when expanded', async () => {
      const message = `${'x'.repeat(60)}\n${'y'.repeat(60)}\nlast line`;
      const wrapper = render({ am_giftcard_message: message });
      expect(wrapper.find('._message').text()).not.toContain('last line');
      await wrapper.find('button').trigger('click');
      expect(wrapper.find('._message').element.textContent).toContain(message);
    });
  });

  it('renders markup-like input and a long email as inert text', () => {
    const email = `${'very.long.address.'.repeat(5)}@example.com`;
    const wrapper = render({
      am_giftcard_recipient_name: '<b>Emma</b>',
      am_giftcard_recipient_email: email,
      am_giftcard_sender_name: '<img src=x onerror=alert(1)>',
      am_giftcard_message: '<script>alert(1)</script>'
    });
    expect(wrapper.find('b').exists()).toBe(false);
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('script').exists()).toBe(false);
    expect(wrapper.text()).toContain('<b>Emma</b>');
    expect(wrapper.text()).toContain('<script>alert(1)</script>');
    expect(wrapper.find('._email').text()).toBe(email);
  });
});
