import { computed } from 'vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { useConstructor } from './use-constructor';
import { constructorPlushNames } from 'src/modules/gift-card/helpers/constructor-labels';
import { countryPhrases } from 'src/modules/gift-card/helpers/constructor-shipping';

export function useConstructorCopy (state: ReturnType<typeof useConstructor>) {
  const i18n = useI18n();
  const t = (key: string, values: Record<string, string | number> = {}) => i18n.t(key, values).toString();
  const stepTitle = computed(() => t(state.step.value === 1 ? 'Build your gift' : 'Personalize & send'));
  const countryName = computed(() =>
    state.countryOptions.find(option => option.code === state.country.value)?.name || ''
  );
  const countryPhrase = computed(() => {
    const phrase = countryPhrases[state.country.value];
    return phrase ? t(phrase) : countryName.value;
  });
  const giftRecap = computed(() => {
    if (state.amountChoice.value) {
      return state.amount.value === undefined ? '' : t('{amount} gift card', { amount: state.formatWhole(state.amount.value / 100) });
    }
    const quantity = state.quantity.value;
    if (state.plush.value === 'commission') {
      return t(quantity > 1 ? '{quantity} Specialty Commissions' : '{quantity} Specialty Commission', { quantity });
    }
    const names = constructorPlushNames[state.plush.value];
    const plush = quantity > 1 ? names.many : names.one;
    return t(state.upgradesEnabled.value ? '{quantity} {plush} · popular upgrades' : '{quantity} {plush} · no upgrades', { quantity, plush });
  });
  const shippingLabel = computed(() => t('Shipping & taxes to {country}', { country: countryPhrase.value }));
  const valueExplanation = computed(() => t(state.amountChoice.value
    ? 'Good for anything they dream up at budsies.com: Budsies, Selfies, puppets, pillows and more.'
    : 'Covers the plushie, shipping & tax, rounded up to the nearest $5. Every dollar stays part of the gift — any leftover can be spent at budsies.com.'));
  const messagePlaceholder = computed(() => {
    if (state.amountChoice.value) return t('Merry Christmas, sweetie! Can\'t wait to see what you create. Love you!');
    return t(state.plush.value === 'selfie'
      ? 'Merry Christmas, sweetie! Can\'t wait to see which photo you pick. Love you!'
      : 'Merry Christmas, sweetie! Can\'t wait to see what you draw. Love you!');
  });
  const name = computed(() => state.recipient.value.trim());
  const recipientCopy = computed(() => {
    const value = state.formattedAmount.value;
    if (!name.value) {
      return {
        deliveryHeading: t('When should they get it?'),
        timezoneLabel: t('Their time zone'),
        timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if they live somewhere else.'),
        balance: t('They get the full balance — any leftover can be spent on anything at budsies.com.'),
        balanceWithValue: t('They get the full {value} balance — any leftover can be spent on anything at budsies.com.', { value })
      };
    }
    const values = { name: name.value, value };
    return {
      deliveryHeading: t('When should {name} get it?', values),
      timezoneLabel: t('{name}\'s time zone', values),
      timezoneHelp: t('We’ll use it for Christmas morning and scheduled dates. Change it if {name} lives somewhere else.', values),
      balance: t('{name} gets the full balance — any leftover can be spent on anything at budsies.com.', values),
      balanceWithValue: t('{name} gets the full {value} balance — any leftover can be spent on anything at budsies.com.', values)
    };
  });
  const deliveryLabel = computed(() => t('Christmas morning (Dec 25, {time})', { time: state.deliveryTime.value }));
  return {
    stepTitle,
    countryName,
    giftRecap,
    shippingLabel,
    valueExplanation,
    messagePlaceholder,
    recipientCopy,
    deliveryLabel
  };
}
