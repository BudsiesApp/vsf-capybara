import { getThumbnailPath } from '@vue-storefront/core/helpers';
import { adaptGiftCardImage } from 'src/modules/gift-card/helpers/amasty-contract';

type Design = ReturnType<typeof adaptGiftCardImage>;

const GIFT_CARD_IMAGE_TYPE = 'am_gift_card';

export function designThumbnail (design: Design): string {
  return getThumbnailPath(design.image, 256, 171, GIFT_CARD_IMAGE_TYPE);
}

export function designBackground (design: Design): string {
  return getThumbnailPath(design.image, design.width, design.height, GIFT_CARD_IMAGE_TYPE);
}

// The card is laid out at its template size, so high-density screens need a double-size image.
export function designBackgroundSources (design: Design): string {
  const double = getThumbnailPath(design.image, design.width * 2, design.height * 2, GIFT_CARD_IMAGE_TYPE);
  return `${designBackground(design)} 1x, ${double} 2x`;
}
