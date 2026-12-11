import { mount } from '@vue/test-utils';
import ConstructorPreview from './ConstructorPreview.vue';
import { adaptGiftCardImage } from 'src/modules/gift-card/helpers/amasty-contract';

jest.mock('@vue-storefront/core/helpers', () => ({ getThumbnailPath: (path: string) => path }));
jest.mock('@vue-storefront/core/application-services', () => ({ useI18n: () => ({ t: (key: string) => key }) }));

(global as any).ResizeObserver = class {
  public observe () {}
  public disconnect () {}
};

describe('indexed gift card preview', () => {
  it('reserves the image ratio before measurement and displays an unknown balance', async () => {
    const template = adaptGiftCardImage({ id: 4, title: 'Card', image_path: '/card.png', width: 580, height: 387,
      elements: [{ name: 'balance', pos_x: 0, pos_y: 0, width: 100, height: 30 }] });
    const wrapper = mount(ConstructorPreview, { propsData: { template } });
    const viewport = wrapper.find('._viewport').element as HTMLElement;
    expect(viewport.style.height).toBe('');
    expect(wrapper.find('._fluid-background').attributes('src')).toBe('/card.png');
    expect((wrapper.find('._canvas').element as HTMLElement).style.visibility).toBe('hidden');
    expect(wrapper.find('._field').text()).toBe('—');
    await wrapper.setProps({ balance: 0 });
    expect(wrapper.find('._field').text()).toBe('$0.00');
    wrapper.destroy();
  });
  it('renders the registered coordinate plane, styles and text safely', async () => {
    const template = adaptGiftCardImage({
      id: 4,
      title: 'Card',
      image_path: '/900x402.png',
      width: 580,
      height: 259,
      elements: [
        {
          name: 'to',
          pos_x: 77,
          pos_y: 138,
          width: 200,
          height: 52,
          custom_css: 'padding: 0; color: rgb(1, 2, 3); font-size: 20px'
        },
        { name: 'balance', pos_x: 308, pos_y: 138, width: 100, height: 52 },
        { name: 'code', pos_x: 366, pos_y: 165, width: 140, height: 54 }
      ]
    });
    const wrapper = mount(ConstructorPreview, {
      propsData: {
        template,
        recipient: '<img src=x onerror=alert(1)>',
        sender: 'Sam',
        message: '',
        coverage: 'Covers one Budsie.',
        balance: 46890
      }
    });
    expect((wrapper.find('._canvas').element as HTMLElement).style.width).toBe('580px');
    expect((wrapper.find('._canvas').element as HTMLElement).style.height).toBe('259px');
    expect((wrapper.find('._field').element as HTMLElement).style.left).toBe('77px');
    expect((wrapper.find('._field').element as HTMLElement).style.top).toBe('138px');
    expect((wrapper.find('._field').element as HTMLElement).style.color).toBe('rgb(1, 2, 3)');
    expect((wrapper.find('._field').element as HTMLElement).style.padding).toBe('0px');
    expect(wrapper.findAll('img')).toHaveLength(2);
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>');
    expect(wrapper.text()).toContain('$468.90');
    expect(wrapper.findAll('._field').at(1).find('div').element.textContent).toBe('$468.90');
    expect(wrapper.text()).toContain('XXXX-XXXX-XXXX');
    expect(wrapper.find('._coverage').exists()).toBe(false);
    await wrapper.setProps({ recipient: 'Alex' });
    expect(wrapper.find('._field').text()).toBe('Alex');
    wrapper.destroy();
  });

  it('ignores the coverage element when present', () => {
    const template = adaptGiftCardImage({
      id: 4,
      title: 'Card',
      image_path: '/card.png',
      width: 580,
      height: 259,
      elements: [{ name: 'covers', pos_x: 1, pos_y: 2, width: 300, height: 50 }]
    });
    const wrapper = mount(ConstructorPreview, { propsData: { template, coverage: 'Coverage text', balance: 100 } });
    expect(wrapper.find('._coverage').exists()).toBe(false);
    expect(wrapper.find('._field').exists()).toBe(false);
    wrapper.destroy();
  });

  it('replaces and restores each independent placeholder', async () => {
    const template = adaptGiftCardImage({ id: 99, title: 'Card', image_path: '/card.png', width: 580, height: 259,
      elements: ['to', 'message', 'from'].map(name => ({ name, pos_x: 0, pos_y: 0, width: 100, height: 50 })) });
    const wrapper = mount(ConstructorPreview, { propsData: { template, balance: 5000 } });
    const texts = () => wrapper.findAll('._field').wrappers.map(field => field.text());
    expect(texts()).toEqual(['Recipient name', 'Your message', 'Sender name']);
    await wrapper.setProps({ recipient: 'Alex', message: 'Hello', sender: 'Sam' });
    expect(texts()).toEqual(['Alex', 'Hello', 'Sam']);
    await wrapper.setProps({ recipient: '', message: '', sender: '' });
    expect(texts()).toEqual(['Recipient name', 'Your message', 'Sender name']);
    wrapper.destroy();
  });

  it('scales the registered grid uniformly to the available viewport', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 290 });
    const template = adaptGiftCardImage({
      id: 4,
      title: 'Card',
      image_path: '/900x402.png',
      width: 580,
      height: 259,
      elements: []
    });
    const wrapper = mount(ConstructorPreview, { propsData: { template, coverage: 'Coverage text', balance: 100 } });
    await wrapper.vm.$nextTick();
    expect((wrapper.find('._canvas').element as HTMLElement).style.transform).toBe('scale(0.5)');
    expect((wrapper.find('._viewport').element as HTMLElement).style.height).toBe('');
    wrapper.destroy();
    if (descriptor) {
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', descriptor);
    } else {
      delete (HTMLElement.prototype as any).clientWidth;
    }
  });
});
