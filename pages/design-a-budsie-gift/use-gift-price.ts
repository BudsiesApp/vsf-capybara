import { computed } from 'vue';
import round from 'lodash-es/round';
import { useStore } from '@vue-storefront/core/application-services';
import { PRODUCT_PRICE_DICTIONARY } from '@vue-storefront/core/modules/catalog';
import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import { GET_ACTIVE_CURRENCY, GET_CURRENCY_EXCHANGE_RATE } from 'src/modules/currency';
import { PriceHelper } from 'src/modules/shared';
import { voucherChoice } from 'theme/helpers/gift-voucher';

export const destinations = ['us', 'gb', 'au', 'other'];

export interface GiftBreakdown {
  budsies: string;
  shipping: string;
  coverage: string;
  total: string;
}

export function useGiftPrice (product: () => Product) {
  const store = useStore();
  const base = computed(() => product() && PriceHelper.getFinalPrice(store.getters[PRODUCT_PRICE_DICTIONARY][product().id]));
  function convert (amount: number) {
    return round(amount * store.getters[GET_CURRENCY_EXCHANGE_RATE], 2);
  }
  function format (amount: number) {
    return store.getters[GET_ACTIVE_CURRENCY].symbol + amount.toLocaleString('en-US', {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    });
  }
  const basePrice = computed(() => product() && format(convert(base.value)));

  function breakdown (destination: string, quantity: number): GiftBreakdown {
    const surcharge = Number(voucherChoice(product(), 'destination', destination).price);
    // Magento GiftVoucher bundles these shipping rates, tax coverage and rounding into one fixed option.
    const shippingRate = destination === 'us' ? 15.95 : 27.95;
    const total = convert((base.value + surcharge) * quantity);
    const budsies = convert(base.value * quantity);
    const shipping = convert(shippingRate * quantity);
    // Allocate currency rounding to the final line so the displayed rows add up to the catalog total.
    const coverage = round(total - budsies - shipping, 2);
    return { budsies: format(budsies), shipping: format(shipping), coverage: format(coverage), total: format(total) };
  }
  return { basePrice, breakdown };
}
