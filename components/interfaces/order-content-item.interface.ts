import CartItemOption from 'core/modules/cart/types/CartItemOption';
import { GiftCardDetails } from 'src/modules/gift-card/helpers/gift-card-details';
import { Customization, CustomizationStateItem, EstimatedShipment } from 'src/modules/customization-system';

export interface OrderContentItem {
  key: string,
  thumbnail: string,
  name: string,
  qty: number,
  customizations?: Customization[],
  customizationState?: CustomizationStateItem[],
  customOptions: CartItemOption[],
  giftCardDetails?: GiftCardDetails,
  estimatedShipment?: EstimatedShipment,
  specialPrice?: string,
  regularPrice: string
}
