import { computed } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import { PRODUCT_PRICE_DICTIONARY } from '@vue-storefront/core/modules/catalog';
import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import { GET_ACTIVE_CURRENCY, GET_CURRENCY_EXCHANGE_RATE } from 'src/modules/currency';
import { PriceHelper } from 'src/modules/shared';
import { voucherChoice } from 'theme/helpers/gift-voucher';

export const destinations = ['us', 'gb', 'au', 'other'];

export function useGiftPrice (product: () => Product) {
  const store = useStore();
  const base = computed(() => product() && PriceHelper.getFinalPrice(store.getters[PRODUCT_PRICE_DICTIONARY][product().id]));
  function amount (surcharge: number, quantity = 1) {
    const converted = (base.value + surcharge) * quantity * store.getters[GET_CURRENCY_EXCHANGE_RATE];
    return store.getters[GET_ACTIVE_CURRENCY].symbol + converted.toLocaleString('en-US', {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    });
  }
  function price (destination: string, quantity = 1) {
    return amount(Number(voucherChoice(product(), 'destination', destination).price), quantity);
  }
  const minimum = computed(() => product() && amount(Math.min(...destinations.map(destination =>
    Number(voucherChoice(product(), 'destination', destination).price)
  ))));
  return { price, minimum };
}
