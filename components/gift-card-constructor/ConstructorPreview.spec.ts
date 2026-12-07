import { mount } from '@vue/test-utils';
import ConstructorPreview from './ConstructorPreview.vue';
import { adaptGiftCardImage } from 'src/modules/gift-card/helpers/amasty-contract';

jest.mock('@vue-storefront/core/helpers', () => ({ getThumbnailPath: (path: string) => path }));

(global as any).ResizeObserver = class {
  public observe () {}
  public disconnect () {}
};

describe('indexed gift card preview', () => {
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
          custom_css: 'color: rgb(1, 2, 3); font-size: 20px'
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
    expect((wrapper.find('._field div').element as HTMLElement).style.color).toBe('rgb(1, 2, 3)');
    expect(wrapper.findAll('img')).toHaveLength(1);
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>');
    expect(wrapper.text()).toContain('$468.90');
    expect(wrapper.findAll('._field').at(1).find('div').element.textContent).toBe('$468.90');
    expect(wrapper.text()).toContain('XXXX-XXXX-XXXX');
    expect(wrapper.find('._coverage').text()).toBe('Covers one Budsie.');
    await wrapper.setProps({ recipient: 'Alex' });
    expect(wrapper.find('._field').text()).toBe('Alex');
    wrapper.destroy();
  });

  it('uses the coverage element when present', () => {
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
    expect(wrapper.find('._field').text()).toBe('Coverage text');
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
    expect((wrapper.find('._viewport').element as HTMLElement).style.height).toBe('129.5px');
    wrapper.destroy();
    if (descriptor) {
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', descriptor);
    } else {
      delete (HTMLElement.prototype as any).clientWidth;
    }
  });
});
