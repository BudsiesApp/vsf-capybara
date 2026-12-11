import {
  mockDispatch,
  mockGetters,
  mockProducts,
  renderPage,
  resetPageState
} from './page-fixtures';
import { CHRISTMAS_RENDER_PROFILE } from 'src/modules/gift-card/helpers/christmas-text-fit';

jest.mock('theme/components/gift-card-constructor/christmas-glyphs', () => ({
  ...jest.requireActual('theme/components/gift-card-constructor/christmas-glyphs'),
  loadChristmasFonts: () => new Promise<void>(() => {}),
  measureChristmasGlyph: () => 500
}));

const note = "Emoji and some special characters can't be printed on the card and will show as boxes.";
const fields = ['recipient', 'message', 'sender'];

function useCard (renderProfile?: string) {
  mockGetters['product/getProductBySkuDictionary'] = {
    ...mockProducts,
    am_gift_card: {
      ...mockProducts.am_gift_card,
      gift_card_images_data: mockProducts.am_gift_card.gift_card_images_data.map((image: any) => ({
        ...image, render_profile: renderProfile
      }))
    }
  };
}

async function openFields () {
  const wrapper = await renderPage();
  await wrapper.find('[data-next]').trigger('click');
  return wrapper;
}

const notes = (wrapper: any) => fields.filter(field => wrapper.find(`#constructor-${field}-unprintable`).exists());

describe('Gift card constructor page: unprintable-character note', () => {
  beforeEach(() => {
    resetPageState();
    useCard(CHRISTMAS_RENDER_PROFILE);
  });

  it('shows the note beneath each field with emoji or Chinese text, and removes only the corrected one', async () => {
    const wrapper = await openFields();
    expect(notes(wrapper)).toEqual([]);
    await wrapper.find('#constructor-recipient').setValue('Alex 🎅');
    await wrapper.find('#constructor-message').setValue('Merry Christmas 你好');
    await wrapper.find('#constructor-sender').setValue('Sam');
    expect(notes(wrapper)).toEqual(['recipient', 'message']);
    expect(wrapper.find('#constructor-recipient-unprintable').text()).toBe(note);
    expect(wrapper.find('#constructor-message').attributes('aria-describedby')).toBe('constructor-message-unprintable');
    await wrapper.find('#constructor-sender').setValue('Sam ❤️');
    expect(notes(wrapper)).toEqual(fields);
    await wrapper.find('._heading button._back').trigger('click');
    expect(wrapper.find('[data-next]').attributes('disabled')).toBeUndefined();
    await wrapper.find('[data-next]').trigger('click');
    expect(notes(wrapper)).toEqual(fields);
    await wrapper.find('#constructor-recipient').setValue('Alex');
    expect(notes(wrapper)).toEqual(['message', 'sender']);
    await wrapper.find('#constructor-sender').setValue('');
    expect(notes(wrapper)).toEqual(['message']);
    expect(wrapper.find('#constructor-message').attributes('aria-describedby')).toBe('constructor-message-unprintable');
    await wrapper.find('#constructor-message').setValue('Merry Christmas');
    expect(notes(wrapper)).toEqual([]);
    expect(wrapper.find('#constructor-message').attributes('aria-describedby')).toBeUndefined();
    wrapper.destroy();
  });

  it('shows no note for text the card fonts print', async () => {
    const wrapper = await openFields();
    await wrapper.find('#constructor-recipient').setValue('José Ñúñez-O\'Brien');
    await wrapper.find('#constructor-message').setValue('Merry Christmas — “love” you!\n\n€100 & more… ÆØÅ ß');
    await wrapper.find('#constructor-sender').setValue('Grandma & Grandpa');
    expect(notes(wrapper)).toEqual([]);
    wrapper.destroy();
  });

  it('shows no note for a card without the Christmas rendering', async () => {
    useCard(undefined);
    const wrapper = await openFields();
    await wrapper.find('#constructor-recipient').setValue('Alex 🎅');
    await wrapper.find('#constructor-message').setValue('你好');
    expect(notes(wrapper)).toEqual([]);
    wrapper.destroy();
  });

  it.each(['[data-submit]', '._mobile-bar button'])('adds the card from %s with the text exactly as typed', async action => {
    const wrapper = await openFields();
    const recipient = 'Alex 🎅';
    const sender = 'Sam ❤️';
    const message = 'Merry Christmas! 🎄 你好\nLove';
    await wrapper.find('#constructor-recipient').setValue(recipient);
    await wrapper.find('#constructor-email').setValue('alex@example.com');
    await wrapper.find('#constructor-sender').setValue(sender);
    await wrapper.find('#constructor-message').setValue(message);
    expect(notes(wrapper)).toEqual(fields);
    expect(wrapper.find('[data-submit]').attributes('disabled')).toBeUndefined();
    expect((wrapper.find('#constructor-recipient').element as HTMLInputElement).value).toBe(recipient);
    await wrapper.find(action).trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    const adds = mockDispatch.mock.calls.filter(call => call[0] === 'cart/addItem');
    expect(adds).toHaveLength(1);
    expect(adds[0][1].productToAdd.product_option.extension_attributes.am_giftcard_options).toMatchObject({
      am_giftcard_recipient_name: recipient,
      am_giftcard_sender_name: sender,
      am_giftcard_message: message
    });
    wrapper.destroy();
  });
});
