import { ConstructorProduct } from 'src/modules/gift-card/helpers/constructor-shipping';

export interface GiftSelection {
  plush: ConstructorProduct;
  quantity: number;
  country: string;
  usState: string;
  upgradesEnabled: boolean;
  amountChoice: string;
  customAmount: string;
}

export interface CardPersonalization {
  recipient: string;
  email: string;
  emailToMe: boolean;
  buyerEmail: string;
  sender: string;
  message: string;
  delivery: 'now' | 'christmas' | 'date';
  deliveryDate: string;
  timezone: string;
}
