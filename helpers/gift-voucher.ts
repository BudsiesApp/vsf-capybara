import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import type { SelectedCustomOption } from '@vue-storefront/core/modules/catalog/types/CustomOption';

export const VOUCHER_SKU = 'budsieDigitalGiftVoucher';
export const VOUCHER_PREFIX = 'gift-voucher-';
export const christmasDate = '2026-12-25';

export interface GiftForm {
  quantity: number,
  children: string[],
  destination: string,
  recipient: string,
  email: string,
  sender: string,
  message: string,
  delivery: 'now' | 'christmas' | 'date',
  date: string,
  zone: string
}

export function voucherChoice (product: Product, key: string, value: string) {
  return product.custom_options.find(option => option.sku === VOUCHER_PREFIX + key)
    .values.find(choice => choice.sku === VOUCHER_PREFIX + value);
}

export function voucherOptions (product: Product, form: GiftForm): SelectedCustomOption[] {
  const scheduled = form.delivery !== 'now';
  const values: Record<string, string> = {
    destination: String(voucherChoice(product, 'destination', form.destination).option_type_id),
    'delivery-mode': String(voucherChoice(product, 'delivery-mode', scheduled ? 'scheduled' : 'now').option_type_id),
    'sender-name': form.sender.trim(),
    'recipient-name': form.recipient.trim(),
    'recipient-email': form.email.trim()
  };
  if (form.message.trim()) values.message = form.message;
  if (scheduled) {
    values['delivery-date'] = form.delivery === 'christmas' ? christmasDate : form.date;
    values.timezone = form.zone;
  }
  form.children.slice(0, form.quantity).forEach((name, index) => {
    values[`child-name-${index + 1}`] = name.trim();
  });
  return product.custom_options.flatMap(option => {
    const value = values[option.sku.slice(VOUCHER_PREFIX.length)];
    return value ? [{ option_id: option.option_id, option_value: value }] : [];
  });
}
