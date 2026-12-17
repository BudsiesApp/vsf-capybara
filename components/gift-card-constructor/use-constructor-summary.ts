import { computed, Ref } from 'vue';
import { adaptPetsiesConstructorProduct, constructorValuation } from 'src/modules/gift-card/helpers/constructor-catalog';

export function useConstructorSummary (state: {
  amountChoice: Ref<string>,
  item: Ref<ReturnType<typeof adaptPetsiesConstructorProduct>>,
  quantity: Ref<number>,
  productLabel: Ref<string>,
  upgradeName: Ref<string>,
  country: Ref<string>,
  selectedStateName: Ref<string>,
  upgradesEnabled: Ref<boolean>,
  ratesStatus: Ref<string>,
  valuation: Ref<ReturnType<typeof constructorValuation> | undefined>,
  upgradesPrice: Ref<number>,
  formatDisplay: (usd: number) => string,
  translate: (key: string, values?: Record<string, string>) => string
}) {
  const { amountChoice, item, quantity, productLabel, upgradeName, country, selectedStateName, upgradesEnabled, ratesStatus,
    valuation, upgradesPrice, formatDisplay, translate } = state;
  const finalPrice = (price: { regular: number; special: number | null }) => price.special ?? price.regular;
  return computed(() => {
    if (amountChoice.value || !item.value) return [];
    const multiple = quantity.value > 1;
    const label = (name: string) => multiple ? translate('{quantity} × {name}', { quantity: String(quantity.value), name }) : name;
    const each = (value: number) => multiple ? translate('{price} each', { price: formatDisplay(value) }) : '';
    return [
      {
        key: 'product',
        label: label(productLabel.value),
        detail: each(finalPrice(item.value.price)),
        amount: formatDisplay(Math.round(finalPrice(item.value.price) * 100) * quantity.value / 100)
      },
      ...(upgradesEnabled.value && item.value.upgrades.length
        ? [{ key: 'upgrades', label: upgradeName.value, detail: '', amount: formatDisplay(upgradesPrice.value * quantity.value) }]
        : []),
      ...(ratesStatus.value === 'ready' || ratesStatus.value === 'loading' ? [
        {
          key: 'shipping',
          label: translate('Shipping · {country}', { country: selectedStateName.value || country.value }),
          amount: valuation.value ? formatDisplay(valuation.value.shippingCents / 100) : '—',
          detail: ''
        },
        {
          key: 'taxes',
          label: translate('Estimated taxes · {country}', { country: selectedStateName.value || country.value }),
          amount: valuation.value ? formatDisplay(valuation.value.taxCents / 100) : '—',
          detail: ''
        }
      ] : [])
    ];
  });
}
