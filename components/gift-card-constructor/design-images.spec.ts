import { adaptGiftCardImage } from 'src/modules/gift-card/helpers/amasty-contract';
import { designBackground, designBackgroundSources, designThumbnail } from './design-images';

jest.mock('@vue-storefront/core/helpers', () => ({
  getThumbnailPath: (path: string, width: number, height: number, type: string) => `${path}@${width}x${height}:${type}`
}));

const wide = adaptGiftCardImage({ id: 1, title: 'Wide', image_path: '/wide.png', width: 580, height: 259, elements: [] });

describe('gift card design image sources', () => {
  it('builds the 1x and 2x preview candidates at the template size', () => {
    expect(designBackground(wide)).toBe('/wide.png@580x259:am_gift_card');
    expect(designBackgroundSources(wide).srcset).toEqual([
      '/wide.png@580x259:am_gift_card 1x',
      '/wide.png@1160x518:am_gift_card 2x'
    ]);
  });

  it('keeps the proportions of a wide card in its 256 px thumbnail', () => {
    expect(designThumbnail(wide)).toBe('/wide.png@256x114:am_gift_card');
  });
});
