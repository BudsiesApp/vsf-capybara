import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import { getCartItemGiftCardDetails, GiftCardDetails } from 'src/modules/gift-card/helpers/gift-card-details';
import { VOUCHER_PREFIX, VOUCHER_SKU } from './gift-voucher';

export interface CartItemGiftDetails extends GiftCardDetails {
  childNames?: string[]
}

export function getCartItemGiftDetails (item: Product): CartItemGiftDetails | undefined {
  if (item.sku !== VOUCHER_SKU) return getCartItemGiftCardDetails(item);

  const options = item.product_option?.extension_attributes?.custom_options;
  if (!options || !item.custom_options) return;

  const values: Record<string, string> = {};
  for (const option of item.custom_options) {
    const saved = options.find(selected => Number(selected.option_id) === Number(option.option_id));
    if (!saved) continue;
    const choice = option.values?.find(value => String(value.option_type_id) === String(saved.option_value));
    values[option.sku.slice(VOUCHER_PREFIX.length)] = choice ? choice.sku.slice(VOUCHER_PREFIX.length) : saved.option_value;
  }
  const date = values['delivery-date'];
  return {
    childNames: Array.from({ length: item.qty }, (_, index) => values[`child-name-${index + 1}`]),
    recipientName: values['recipient-name'],
    recipientEmail: values['recipient-email'],
    senderName: values['sender-name'],
    message: values.message,
    delivery: date
      ? { kind: date.endsWith('-12-25') ? 'christmas' : 'scheduled', date, timezone: values.timezone }
      : { kind: 'immediate' },
    coverage: { product: 'budsie', quantity: item.qty, upgrades: [], countryCode: values.destination?.toUpperCase() }
  };
}
