import { computed, Ref } from 'vue';
import { adaptConstructorProduct, constructorValuation } from 'src/modules/gift-card/helpers/constructor-catalog';
import { ConstructorProduct } from 'src/modules/gift-card/helpers/constructor-shipping';

export function useConstructorSummary (state: {
  amountChoice: Ref<string>,
  item: Ref<ReturnType<typeof adaptConstructorProduct>>,
  quantity: Ref<number>,
  plush: Ref<ConstructorProduct | ''>,
  country: Ref<string>,
  selectedStateName: Ref<string>,
  upgradesEnabled: Ref<boolean>,
  ratesStatus: Ref<string>,
  valuation: Ref<ReturnType<typeof constructorValuation> | undefined>,
  upgradesPrice: Ref<number>,
  formatDisplay: (usd: number) => string,
  translate: (key: string, values?: Record<string, string>) => string
}) {
  const { amountChoice, item, quantity, plush, country, selectedStateName, upgradesEnabled, ratesStatus, valuation,
    upgradesPrice, formatDisplay, translate } = state;
  const finalPrice = (price: { regular: number; special: number | null }) => price.special ?? price.regular;
  return computed(() => {
    if (amountChoice.value || !item.value) return [];
    const multiple = quantity.value > 1;
    const label = (name: string) => multiple ? translate('{quantity} × {name}', { quantity: String(quantity.value), name }) : name;
    const each = (value: number) => multiple ? translate('{price} each', { price: formatDisplay(value) }) : '';
    return [
      {
        key: 'plush',
        label: label(plush.value === 'budsie' ? 'Budsie' : plush.value === 'selfie' ? 'Selfie' : translate('Specialty Commission')),
        detail: plush.value === 'commission'
          ? translate('Our most detailed plushie — custom pattern, specialty furs, progress photos and two rounds of changes included.')
          : each(finalPrice(item.value.price)),
        amount: formatDisplay(Math.round(finalPrice(item.value.price) * 100) * quantity.value / 100)
      },
      ...(upgradesEnabled.value && plush.value !== 'commission'
        ? [{ key: 'upgrades', label: translate('Popular upgrades'), detail: '', amount: formatDisplay(upgradesPrice.value * quantity.value) }]
        : []),
      ...(ratesStatus.value === 'ready' || ratesStatus.value === 'loading' ? [{
        key: 'shipping',
        label: translate('Shipping & taxes · {country}', { country: selectedStateName.value || country.value }),
        amount: valuation.value ? formatDisplay((valuation.value.shippingCents + valuation.value.taxCents) / 100) : '—',
        detail: ''
      },
      ...(valuation.value?.roundingCents ? [{ key: 'rounding', label: translate('Rounded up to the nearest $5'), amount: formatDisplay(valuation.value.roundingCents / 100), detail: '' }] : [])] : [])
    ];
  });
}
