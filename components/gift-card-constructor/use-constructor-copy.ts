import { computed } from 'vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { useConstructor } from './use-constructor';
import { coverageCountryPhrases } from 'src/modules/gift-card/helpers/constructor-shipping';

export function useConstructorCopy (state: ReturnType<typeof useConstructor>) {
  const i18n = useI18n();
  const t = (key: string, values: Record<string, string | number> = {}) => i18n.t(key, values).toString();
  const multiple = computed(() => state.quantity.value > 1);
  const stepTitle = computed(() => t(state.step.value === 1 ? 'Build Your Gift' : 'Personalize & Send'));
  const name = computed(() => state.plush.value === 'budsie' ? 'Budsie' : 'Selfie');
  const plural = computed(() => state.plush.value === 'budsie' ? 'Budsies' : 'Selfies');
  const countryName = computed(() =>
    state.countryOptions.find(option => option.code === state.country.value)?.name || ''
  );
  const countryPhrase = computed(() => {
    const phrase = coverageCountryPhrases[state.country.value];
    return phrase ? t(phrase) : countryName.value;
  });
  const giftTitle = computed(() => {
    if (multiple.value) {
      return t('Gift card for {quantity} {plush}', { quantity: state.quantity.value, plush: t(plural.value) });
    }
    return t(state.plush.value === 'budsie' ? 'Budsie gift card' : 'Selfie gift card');
  });
  const selectedPlush = computed(() => state.plushOptions.value.find(option => option.id === state.plush.value));
  const upgradeDescription = computed(() => {
    if (!state.upgradesEnabled.value) {
      return t('No upgrades');
    }
    const upgrades = state.upgradeOptions.value.map(option => option.name).join(', ');
    return multiple.value ? t('{upgrades}, on each', { upgrades }) : upgrades;
  });
  const shippingLabel = computed(() => {
    const domestic = state.country.value === 'US';
    if (domestic) {
      return t(multiple.value
        ? 'Standard shipping for {quantity} plushies to {country}'
        : 'Standard shipping to {country}', {
        quantity: state.quantity.value,
        country: countryPhrase.value
      });
    }
    return t(multiple.value
      ? 'Standard international shipping for {quantity} plushies to {country}'
      : 'Standard international shipping to {country}', {
      quantity: state.quantity.value,
      country: countryPhrase.value
    });
  });
  const balanceNote = computed(() => {
    if (multiple.value) {
      return state.upgradesEnabled.value
        ? 'A {value} balance covers these {quantity} {plush}, their upgrades & shipping at today’s prices.'
        : 'A {value} balance covers these {quantity} {plush} & shipping at today’s prices.';
    }
    return state.upgradesEnabled.value
      ? 'A {value} balance covers this {plush}, its upgrades & shipping at today’s prices.'
      : 'A {value} balance covers this {plush} & shipping at today’s prices.';
  });
  const notePlush = computed(() => t(multiple.value ? plural.value : name.value));
  const messagePlaceholder = computed(() => {
    if (state.plush.value === 'budsie') {
      return t(multiple.value
        ? 'Merry Christmas! Pick your favorite drawings and Budsies will turn them into plushies just for you.'
        : 'Merry Christmas! Pick your favorite drawing and Budsies will turn it into a plush just for you.');
    }
    return t(multiple.value
      ? 'Merry Christmas! Pick your favorite photos and Budsies will turn them into dolls just for you.'
      : 'Merry Christmas! Pick a favorite photo and Budsies will turn it into a doll just for you.');
  });
  const previewLabel = computed(() => {
    if (!state.email.value) {
      return t('What they’ll see in their email');
    }
    return t(state.scheduled.value ? 'Arrives Dec 25 at {email}' : 'Sends now to {email}', {
      email: state.email.value
    });
  });
  const christmas = new Date(new Date().getFullYear(), 11, 25);
  const deliveryLabel = computed(() => t('{weekday}, December 25 at {time}', {
    weekday: new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(christmas),
    time: state.deliveryTime.value
  }));
  return {
    stepTitle,
    countryName,
    giftTitle,
    selectedPlush,
    upgradeDescription,
    shippingLabel,
    balanceNote,
    notePlush,
    messagePlaceholder,
    previewLabel,
    deliveryLabel
  };
}
