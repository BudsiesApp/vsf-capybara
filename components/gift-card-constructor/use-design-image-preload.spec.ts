import { defineComponent, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { adaptGiftCardImage } from 'src/modules/gift-card/helpers/amasty-contract';
import { useDesignImagePreload } from './use-design-image-preload';

jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  getThumbnailPath: (path: string, width: number, height: number) => `${path}@${width}x${height}`
}));

const design = (id: number, extra: Record<string, unknown> = {}) => adaptGiftCardImage({
  id, title: `Card ${id}`, image_path: `/card-${id}.png`, width: 580, height: 387, elements: [], ...extra
});

let requested: string[];
let readyState: string;
let idleCallbacks: (() => void)[];

class FakeImage {
  public fetchPriority = '';
  private currentSrcset = '';
  public set srcset (value: string) { this.currentSrcset = value; }
  public set src (value: string) { requested.push(`${value}|${this.fetchPriority}|${this.currentSrcset}`); }
}

const mountWith = (designs: ReturnType<typeof design>[]) => {
  const list = ref(designs);
  const wrapper = mount(defineComponent({
    setup () {
      useDesignImagePreload(list);
      return () => null;
    }
  }));
  return { list, wrapper };
};

describe('gift card design image preload', () => {
  beforeEach(() => {
    requested = [];
    idleCallbacks = [];
    readyState = 'loading';
    (global as any).Image = FakeImage;
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => readyState });
    (window as any).requestIdleCallback = (callback: () => void) => idleCallbacks.push(callback);
    (window as any).cancelIdleCallback = jest.fn();
  });

  it('waits for the window load event before scheduling one idle batch', () => {
    mountWith([design(1)]);
    expect(idleCallbacks).toHaveLength(0);
    window.dispatchEvent(new Event('load'));
    expect(idleCallbacks).toHaveLength(1);
    expect(requested).toHaveLength(0);
  });

  it('schedules at once when the document is already complete', () => {
    readyState = 'complete';
    mountWith([design(1)]);
    expect(idleCallbacks).toHaveLength(1);
  });

  it('falls back to a timer without requestIdleCallback', () => {
    jest.useFakeTimers();
    delete (window as any).requestIdleCallback;
    readyState = 'complete';
    mountWith([design(1)]);
    expect(requested).toHaveLength(0);
    jest.runAllTimers();
    expect(requested).toHaveLength(2);
    jest.useRealTimers();
  });

  it('waits for a late catalog and schedules once', async () => {
    readyState = 'complete';
    const { list } = mountWith([]);
    expect(idleCallbacks).toHaveLength(0);
    list.value = [design(1)];
    await Promise.resolve();
    list.value = [design(1), design(2)];
    await Promise.resolve();
    expect(idleCallbacks).toHaveLength(1);
  });

  it('removes pending work on unmount', () => {
    const { wrapper } = mountWith([design(1)]);
    wrapper.destroy();
    window.dispatchEvent(new Event('load'));
    expect(idleCallbacks).toHaveLength(0);
  });

  it('requests the first memorial preview, then thumbnails, then other previews in catalog order', () => {
    readyState = 'complete';
    mountWith([design(1), design(2, { is_memorial: true }), design(3, { is_memorial: true })]);
    idleCallbacks[0]();
    const preview = (id: number) => `/card-${id}.png@580x387|low|/card-${id}.png@580x387 1x, /card-${id}.png@1160x774 2x`;
    const thumbnail = (id: number) => `/card-${id}.png@256x171|low|`;
    expect(requested).toEqual([
      preview(2),
      thumbnail(1), thumbnail(2), thumbnail(3),
      preview(1), preview(3)
    ]);
  });
});
