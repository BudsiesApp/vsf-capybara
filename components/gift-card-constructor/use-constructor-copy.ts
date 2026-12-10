import { computed } from 'vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { useConstructor } from './use-constructor';
import { coverageCountryPhrases } from 'src/modules/gift-card/helpers/constructor-shipping';

export function useConstructorCopy (state: ReturnType<typeof useConstructor>) {
  const i18n = useI18n();
  const t = (key: string, values: Record<string, string | number> = {}) => i18n.t(key, values).toString();
  const multiple = computed(() => state.quantity.value > 1);
  const stepTitle = computed(() => t(state.step.value === 1 ? 'Build Your Gift' : 'Personalize & Send'));
  const name = computed(() => state.plush.value === 'budsie' ? 'Budsie' : state.plush.value === 'selfie' ? 'Selfie' : 'Specialty Commission');
  const plural = computed(() => state.plush.value === 'budsie' ? 'Budsies' : state.plush.value === 'selfie' ? 'Selfies' : 'Specialty Commissions');
  const countryName = computed(() =>
    state.countryOptions.find(option => option.code === state.country.value)?.name || ''
  );
  const countryPhrase = computed(() => {
    const phrase = coverageCountryPhrases[state.country.value];
    return phrase ? t(phrase) : countryName.value;
  });
  const giftTitle = computed(() => {
    if (state.amountChoice.value) return t('Gift Card Value');
    if (state.plush.value === 'commission') {
      return t('Gift card for {quantity} {plush}', { quantity: state.quantity.value, plush: t(multiple.value ? plural.value : name.value) });
    }
    if (multiple.value) {
      return t('Gift card for {quantity} {plush}', { quantity: state.quantity.value, plush: t(plural.value) });
    }
    return t(state.plush.value === 'budsie' ? 'Budsie gift card' : 'Selfie gift card');
  });
  const selectedPlush = computed(() => state.plushOptions.value.find(option => option.id === state.plush.value));
  const upgradeDescription = computed(() => {
    if (state.plush.value === 'commission') return '';
    if (!state.upgradesEnabled.value) {
      return t('No upgrades');
    }
    const upgrades = state.upgradeOptions.value.map(option => option.name).join(', ');
    return multiple.value ? t('{upgrades}, on each', { upgrades }) : upgrades;
  });
  const shippingLabel = computed(() => {
    return t('Shipping & taxes for {quantity} to {country}', {
      quantity: state.quantity.value,
      country: countryPhrase.value
    });
  });
  const balanceNote = computed(() => {
    const hasUpgrades = state.plush.value !== 'commission' && state.upgradesEnabled.value;
    if (multiple.value) {
      return hasUpgrades
        ? 'A {value} balance covers these {quantity} {plush}, their upgrades & shipping at today’s prices.'
        : 'A {value} balance covers these {quantity} {plush} & shipping at today’s prices.';
    }
    return hasUpgrades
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
    const email = state.emailToMe.value ? state.buyerEmail.value : state.email.value;
    if (!email) {
      return t('What they’ll see in their email');
    }
    if (state.delivery.value === 'date') return t('Arrives {date} at {email}', { date: state.deliveryDate.value, email });
    return t(state.scheduled.value ? 'Arrives Dec 25 at {email}' : 'Sends now to {email}', {
      email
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
