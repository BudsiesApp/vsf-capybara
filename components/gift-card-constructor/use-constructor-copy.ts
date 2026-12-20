import { computed } from 'vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { useConstructor } from './use-constructor';
import { constructorQuantityPhrase } from 'src/modules/gift-card/helpers/constructor-labels';
import { countryPhrases } from 'src/modules/gift-card/helpers/constructor-shipping';

export function useConstructorCopy (state: ReturnType<typeof useConstructor>) {
  const i18n = useI18n();
  const t = (key: string, values: Record<string, string | number> = {}) => i18n.t(key, values).toString();
  const stepTitle = computed(() => t(state.step.value === 1 ? 'Build your gift card' : 'Personalize & send'));
  const countryName = computed(() =>
    state.countryOptions.find(option => option.code === state.country.value)?.name || ''
  );
  const countryPhrase = computed(() => {
    const phrase = countryPhrases[state.country.value];
    return phrase ? t(phrase) : countryName.value;
  });
  const stateRecap = (recap: string) =>
    state.selectedStateName.value ? `${recap} · ${state.selectedStateName.value}, ${countryName.value}` : recap;
  const giftRecap = computed(() => {
    if (state.amountChoice.value) {
      return state.amount.value === undefined ? '' : t('{amount} gift card', { amount: state.formatWhole(state.amount.value / 100) });
    }
    if (!state.selectedProduct.value) return '';
    const { key, values } = constructorQuantityPhrase(state.selectedProduct.value.id, state.quantity.value);
    const product = t(key, values);
    if (!state.upgradeOptions.value.length) return stateRecap(product);
    return stateRecap(t(state.upgradesEnabled.value ? '{product} · {upgrade}' : '{product} · no upgrades', {
      product,
      upgrade: state.upgradeName.value
    }));
  });
  const recapLabel = computed(() => t(state.amountChoice.value ? 'Your gift:' : 'Calculated for:'));
  const destination = computed(() => state.selectedStateName.value || countryPhrase.value);
  const shippingLabel = computed(() => t('Shipping to {country}', { country: destination.value }));
  const taxesLabel = computed(() => t('Estimated taxes to {country}', { country: destination.value }));
  const valueExplanation = computed(() => t(!state.productId.value
    ? 'Good for anything at mypetsies.com: custom plush, pillows, blankets and more.'
    : 'We add up the product cost, selected upgrades, shipping & tax, then round up to the nearest $5. Your friend can spend the full amount on anything at mypetsies.com.'));
  const messagePlaceholder = computed(() => t(state.amountChoice.value
    ? 'Merry Christmas, sweetie! Can\'t wait to see what you choose. Love you!'
    : 'Merry Christmas, sweetie! Can\'t wait to see which photo you pick. Love you!'));
  const name = computed(() => state.recipient.value.trim());
  const recipientCopy = computed(() => {
    if (!name.value) {
      return {
        deliveryHeading: t('When should they get it?'),
        timezoneLabel: t('Their time zone'),
        timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if they live somewhere else.'),
        balance: t('They can spend the full amount on anything at mypetsies.com.')
      };
    }
    const values = { name: name.value };
    return {
      deliveryHeading: t('When should {name} get it?', values),
      timezoneLabel: t('{name}\'s time zone', values),
      timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if {name} lives somewhere else.', values),
      balance: t('{name} can spend the full amount on anything at mypetsies.com.', values)
    };
  });
  return {
    stepTitle,
    countryName,
    giftRecap,
    recapLabel,
    shippingLabel,
    taxesLabel,
    valueExplanation,
    messagePlaceholder,
    recipientCopy
  };
}
