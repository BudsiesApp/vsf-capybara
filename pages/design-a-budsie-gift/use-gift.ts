import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import type { ValidationObserver } from 'vee-validate';
import { useStore, useRouter, useI18n } from '@vue-storefront/core/application-services';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { PRODUCT_PRICE_DICTIONARY } from '@vue-storefront/core/modules/catalog';
import type Product from '@vue-storefront/core/modules/catalog/types/Product';
import { GET_ACTIVE_CURRENCY, GET_CURRENCY_EXCHANGE_RATE } from 'src/modules/currency';
import { PriceHelper } from 'src/modules/shared';
import ServerError from 'src/modules/shared/types/server-error';
import { canonicalTimezone, christmasDeliveryAvailable, constructorToday, validConstructorDate } from 'src/modules/gift-card/helpers/constructor-timezones';
import { GiftForm, voucherChoice, voucherOptions } from 'theme/helpers/gift-voucher';

export interface GiftStock {
  isLoading: boolean,
  isLoaded: boolean,
  isInStock: boolean,
  manageQuantity: boolean,
  max: number
}

export function useGift (props: { product: Product, stock: GiftStock }) {
  const store = useStore();
  const router = useRouter();
  const i18n = useI18n();
  const form = reactive<GiftForm>({
    quantity: 1, children: ['', '', '', '', ''], destination: 'us', recipient: '', email: '', sender: '', message: '',
    delivery: 'christmas', date: '', zone: ''
  });
  const names = computed(() => {
    const active = form.children.slice(0, form.quantity).map(name => name.trim()).filter(Boolean);
    return active.length > 1 ? `${active.slice(0, -1).join(', ')} & ${active[active.length - 1]}` : active[0];
  });
  const total = computed(() => {
    const price = store.getters[PRODUCT_PRICE_DICTIONARY][props.product.id];
    const surcharge = voucherChoice(props.product, 'destination', form.destination).price;
    const usd = (PriceHelper.getFinalPrice(price) + Number(surcharge)) * form.quantity;
    const amount = usd * store.getters[GET_CURRENCY_EXCHANGE_RATE];
    return store.getters[GET_ACTIVE_CURRENCY].symbol + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  });
  const zones = ref<string[]>([]);
  const recipientZone = computed(() => {
    const zone = canonicalTimezone(form.zone.trim());
    // Intl also resolves numeric offsets, but Magento requires a named zone.
    return zone && !/^[+-]/.test(zone) ? zone : '';
  });
  const today = ref('');
  const christmas = ref(true);
  const expired = ref(false);
  const zoneError = ref(false);
  const validDate = ref('');
  const dateError = computed(() => form.delivery === 'date' && !!recipientZone.value && !!form.date && !validDate.value);
  function updateSchedule (submitting = false) {
    const now = new Date();
    const zone = recipientZone.value;
    zoneError.value = !zone && form.delivery !== 'now' && submitting;
    today.value = constructorToday(zone, now);
    validDate.value = validConstructorDate(form.date, zone, now) ? form.date : '';
    if (!zone) return;
    christmas.value = christmasDeliveryAvailable([{ value: zone, label: zone }], '07:00', now, 2026);
    if (!christmas.value && form.delivery === 'christmas') {
      form.delivery = 'now';
      expired.value = submitting;
    }
  }
  onMounted(() => {
    form.zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    zones.value = Array.from(new Set([form.zone, 'UTC', ...Intl.supportedValuesOf('timeZone')]));
    updateSchedule();
  });
  watch(() => [form.zone, form.date, form.delivery], () => updateSchedule());

  const observer = ref<InstanceType<typeof ValidationObserver>>();
  const element = ref<HTMLFormElement>();
  const busy = ref(false);
  const unavailable = computed(() => props.stock.manageQuantity && (!props.stock.isInStock || props.stock.max < form.quantity));
  const disabled = computed(() => busy.value || !props.stock.isLoaded || props.stock.isLoading || unavailable.value);
  async function submit () {
    if (disabled.value) return;
    busy.value = true;
    try {
      expired.value = false;
      updateSchedule(true);
      const valid = await observer.value.validate();
      if (!valid || expired.value || dateError.value || zoneError.value) {
        await nextTick();
        const field = element.value.querySelector<HTMLElement>('[aria-invalid="true"]');
        field?.focus({ preventScroll: true });
        field?.scrollIntoView({ block: 'center' });
        return;
      }
      const productToAdd = {
        ...props.product,
        qty: form.quantity,
        product_option: { extension_attributes: { custom_options: voucherOptions(props.product, { ...form, zone: recipientZone.value }) } }
      };
      // An in-flight cart sync can swallow Magento's duplicate-gift error.
      await store.dispatch('cart/waitForIdle');
      const result = await store.dispatch('cart/addItem', { productToAdd });
      const errors = result?.clientNotifications?.filter(notification => notification.type === 'error');
      if (errors?.length) {
        await Promise.all(errors.map(error => store.dispatch('notification/spawnNotification', error)));
        return;
      }
      // addItem can resolve while Magento is still refreshing the previous cart total.
      await store.dispatch('cart/waitForIdle');
      await router.push(localizedRoute({ name: 'detailed-cart' }));
    } catch (error) {
      if (error instanceof ServerError) return;
      await store.dispatch('notification/spawnNotification', {
        type: 'danger', message: i18n.t('Unable to add the gift. Please try again.'), action1: { label: i18n.t('OK') }
      });
    } finally {
      busy.value = false;
    }
  }
  return { form, names, total, zones, today, christmas, expired, zoneError, validDate, dateError, observer, element, unavailable, disabled, submit };
}
