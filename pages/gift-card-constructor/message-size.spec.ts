import { renderPage, resetPageState } from './page-fixtures';

let shown = false;

describe('Gift card constructor page: message field size', () => {
  beforeAll(() => {
    // jsdom has no layout: a shown box's content height grows by one line per 20 characters.
    Object.defineProperty(HTMLTextAreaElement.prototype, 'scrollHeight', {
      configurable: true,
      get () { return shown ? 70 + 20 * Math.floor(this.value.length / 20) : 0; }
    });
  });

  afterAll(() => {
    delete (HTMLTextAreaElement.prototype as any).scrollHeight;
  });

  beforeEach(() => {
    resetPageState();
    shown = false;
  });

  it('keeps its three-row height while hidden and grows and shrinks with the message once shown', async () => {
    const wrapper = await renderPage();
    const message = wrapper.find('#constructor-message');
    const height = () => (message.element as HTMLTextAreaElement).style.height;
    expect(height()).toBe('auto');

    await wrapper.find('[data-next]').trigger('click');
    shown = true;
    await message.setValue('Merry Christmas, sweetie! Can\'t wait to see what you draw. Love you!');
    expect(height()).toBe('130px');
    await message.setValue('Hi');
    expect(height()).toBe('70px');
    wrapper.destroy();
  });
});
