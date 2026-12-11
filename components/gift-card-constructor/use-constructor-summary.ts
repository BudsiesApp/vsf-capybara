import { computed, Ref } from 'vue';
import { adaptConstructorProduct, constructorValuation } from 'src/modules/gift-card/helpers/constructor-catalog';
import { ConstructorProduct, countryPhrases } from 'src/modules/gift-card/helpers/constructor-shipping';

export function useConstructorSummary (state: {
  amountChoice: Ref<string>,
  item: Ref<ReturnType<typeof adaptConstructorProduct>>,
  quantity: Ref<number>,
  plush: Ref<ConstructorProduct>,
  country: Ref<string>,
  upgradesEnabled: Ref<boolean>,
  ratesStatus: Ref<string>,
  valuation: Ref<ReturnType<typeof constructorValuation> | undefined>,
  upgradesPrice: Ref<number>,
  formattedAmount: Ref<string>,
  countryOptions: { code: string; name: string }[],
  formatDisplay: (usd: number) => string,
  translate: (key: string, values?: Record<string, string>) => string
}) {
  const { amountChoice, item, quantity, plush, country, upgradesEnabled, ratesStatus, valuation,
    upgradesPrice, formattedAmount, countryOptions, formatDisplay, translate } = state;
  const finalPrice = (price: { regular: number; special: number | null }) => price.special ?? price.regular;
  return computed(() => {
    if (amountChoice.value || !item.value) return [];
    const multiple = quantity.value > 1;
    const label = (name: string) => multiple ? translate('{quantity} × {name}', { quantity: String(quantity.value), name }) : name;
    const each = (value: number) => multiple ? translate('{price} each', { price: formatDisplay(value) }) : '';
    const phrase = countryPhrases[country.value];
    const destination = phrase ? translate(phrase) : countryOptions.find(option => option.code === country.value)?.name || '';
    return [
      {
        key: 'plush',
        label: label(plush.value === 'budsie' ? 'Budsie' : plush.value === 'selfie' ? 'Selfie' : translate('Specialty Commission')),
        detail: plush.value === 'commission' ? translate('A detailed custom plush with specialty fabrics and previews included.') : each(finalPrice(item.value.price)),
        regular: item.value.price.special !== null ? formatDisplay(Math.round(item.value.price.regular * 100) * quantity.value / 100) : '',
        amount: formatDisplay(Math.round(finalPrice(item.value.price) * 100) * quantity.value / 100)
      },
      ...(upgradesEnabled.value && plush.value !== 'commission'
        ? [{ key: 'upgrades', label: translate('Popular upgrades'), detail: '', regular: '', amount: formatDisplay(upgradesPrice.value * quantity.value) }]
        : []),
      ...(ratesStatus.value === 'ready' || ratesStatus.value === 'loading' ? [{
        key: 'shipping', label: translate('Shipping & taxes'), amount: valuation.value ? formatDisplay((valuation.value.shippingCents + valuation.value.taxCents) / 100) : '—',
        detail: translate(multiple ? '{quantity} plushies, to {country}' : 'To {country}', { quantity: String(quantity.value), country: destination }), regular: ''
      },
      ...(valuation.value?.roundingCents ? [{ key: 'rounding', label: translate('Rounded up to the nearest $5'), amount: formatDisplay(valuation.value.roundingCents / 100), detail: '', regular: '' }] : []),
      { key: 'total', label: translate('Gift Card Value'), amount: formattedAmount.value || '—', detail: '', regular: '' }] : [])
    ];
  });
}
