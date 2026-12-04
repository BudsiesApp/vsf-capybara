import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { SearchQuery } from 'storefront-query-builder';
import { useI18n, useRouter, useStore } from '@vue-storefront/core/application-services';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { formatPrice, ProductPrice } from '@vue-storefront/core/helpers/price';
import { htmlDecode } from '@vue-storefront/core/filters';
import { getThumbnailPath } from '@vue-storefront/core/helpers';
import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { GET_ACTIVE_CURRENCY, GET_CURRENCY_EXCHANGE_RATE } from 'src/modules/currency';
import { PERSISTED_CUSTOMER_FIRST_NAME, PERSISTED_CUSTOMER_LAST_NAME } from 'src/modules/persisted-customer-data';
import { adaptConstructorProduct, constructorAmountCents, constructorUpgradeSkus, getCatalogPrice } from 'src/modules/gift-card/helpers/constructor-catalog';
import { makeConstructorCardOptions } from 'src/modules/gift-card/helpers/amasty-contract';
import { constructorDesignIds, eligibleConstructorDesigns } from 'src/modules/gift-card/helpers/constructor-designs';
import { constructorCoverage } from 'src/modules/gift-card/helpers/constructor-coverage';
import { ConstructorPlush, getConstructorShipping, shippingCountries } from 'src/modules/gift-card/helpers/constructor-shipping';
import { constructorTimezoneOptions, normalizeConstructorTimezone } from 'src/modules/gift-card/helpers/constructor-timezones';
import { GiftCardImage } from 'src/modules/gift-card/types/GiftCardImage';
import ServerError from 'src/modules/shared/types/server-error';

const countries: { code: string, name: string }[] = require('@vue-storefront/i18n/resource/countries.json');
const giftCardSku = 'am_gift_card';
export type PlushSkus = Record<ConstructorPlush, string>;

export async function loadConstructorProducts (store: any, plushSkus: PlushSkus): Promise<void> {
  const skus = [...new Set([giftCardSku, ...Object.values(plushSkus), ...Object.values(constructorUpgradeSkus).flat()])];
  const query = new SearchQuery().applyFilter({ key: 'sku', value: { in: skus } });
  await store.dispatch('product/findProducts', { query, size: skus.length, options: { prefetchGroupProducts: false } });
}

export function useConstructor (plushSkus: PlushSkus) {
  const store = useStore();
  const router = useRouter();
  const i18n = useI18n();
  const translate = (key: string, values: Record<string, string> = {}) => i18n.t(key, values).toString();
  const step = ref(1);
  const plush = ref<ConstructorPlush>('budsie');
  const quantity = ref(1);
  const country = ref('US');
  const upgradesEnabled = ref(false);
  const designId = ref<number>();
  const recipient = ref('');
  const email = ref('');
  const sender = ref('');
  const message = ref('');
  const scheduled = ref(true);
  const timezone = ref('America/New_York');
  const submitting = ref(false);
  const products = computed<Record<string, Product>>(() => store.getters['product/getProductBySkuDictionary'] || {});
  const prices = computed<Record<string, ProductPrice>>(() => Object.values(products.value).reduce<Record<string, ProductPrice>>((result, product) => {
    const price = getCatalogPrice(product);
    if (price && product.id != null) result[product.id] = price;
    return result;
  }, {}));
  const itemFor = (kind: ConstructorPlush) => adaptConstructorProduct(kind, products.value[plushSkus[kind]], products.value, prices.value);
  const item = computed(() => itemFor(plush.value));
  const cardProduct = computed(() => products.value[giftCardSku]);
  const designs = computed(() => eligibleConstructorDesigns((cardProduct.value?.gift_card_images_data || []) as GiftCardImage[], constructorDesignIds[plush.value]));
  watch(designs, list => {
    if (!list.some(image => image.id === designId.value)) designId.value = list[0]?.id;
  }, { immediate: true });
  const selectedDesign = computed(() => designs.value.find(image => image.id === designId.value));
  const ready = computed(() => !!item.value && !!cardProduct.value && !!selectedDesign.value);
  const shipping = computed(() => getConstructorShipping(plush.value, quantity.value, country.value));
  const amount = computed(() => item.value ? constructorAmountCents(item.value, quantity.value, upgradesEnabled.value, shipping.value) : undefined);
  const countryOptions = countries.filter(option => shippingCountries.includes(option.code));
  const coverage = computed(() => constructorCoverage(quantity.value, plush.value, upgradesEnabled.value ? item.value?.upgrades.map(upgrade => upgrade.option.name || '') || [] : [], country.value, countryOptions.find(option => option.code === country.value)?.name || '', translate));
  const format = (usd: number) => formatPrice(usd * store.getters[GET_CURRENCY_EXCHANGE_RATE], store.getters[GET_ACTIVE_CURRENCY]?.symbol);
  const formatCents = (usd: number) => `${store.getters[GET_ACTIVE_CURRENCY]?.symbol ?? ''}${(usd * store.getters[GET_CURRENCY_EXCHANGE_RATE]).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const finalPrice = (price: { regular: number, special: number | null }) => price.special ?? price.regular;
  const upgradesPrice = computed(() => (item.value?.upgrades || []).reduce((sum, upgrade) => sum + finalPrice(upgrade.price), 0));
  const descriptionText = (description?: string) => htmlDecode((description || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  const designThumbnail = (image: string) => getThumbnailPath(image, 200, 90, 'am_gift_card');
  const upgradeThumbnail = (image: string) => /^https?:\/\//.test(image) ? image : getThumbnailPath(image, 210, 210, '');
  const plushThumbnail = (image: string) => getThumbnailPath(image, 240, 240, 'product');

  const updateSender = () => {
    sender.value = store.getters['user/isLoggedIn']
      ? [store.getters[PERSISTED_CUSTOMER_FIRST_NAME], store.getters[PERSISTED_CUSTOMER_LAST_NAME]].filter(Boolean).join(' ').trim()
      : '';
  };
  const events = ['session-after-started', 'user-after-loggedin', 'user-after-logout'];
  onMounted(() => {
    timezone.value = normalizeConstructorTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    updateSender();
    events.forEach(event => EventBus.$on(event, updateSender));
  });
  onBeforeUnmount(() => events.forEach(event => EventBus.$off(event, updateSender)));

  async function submit () {
    if (submitting.value || !ready.value || !cardProduct.value || amount.value === undefined || !designId.value) return;
    submitting.value = true;
    try {
      const options = makeConstructorCardOptions({ imageId: designId.value, amountCents: amount.value, sender: sender.value, recipient: recipient.value, email: email.value, message: message.value, coverage: coverage.value, scheduled: scheduled.value, timezone: timezone.value, year: new Date().getFullYear() });
      const productToAdd = { ...cardProduct.value, qty: 1, product_option: { extension_attributes: { am_giftcard_options: options } } };
      await store.dispatch('cart/addItem', { productToAdd });
      await router.push(localizedRoute({ name: 'detailed-cart' }));
    } catch (error) {
      // The cart request already reported a server rejection.
      if (error instanceof ServerError) return;
      await store.dispatch('notification/spawnNotification', { type: 'danger', message: translate('Unable to add the gift card. Please try again.'), action1: { label: translate('OK') } });
    } finally { submitting.value = false; }
  }

  return { step, plush, quantity, country, upgradesEnabled, designId, recipient, email, sender, message, scheduled, timezone, submitting, item, itemFor, designs, selectedDesign, ready, shipping, amount, countryOptions, coverage, format, formatCents, finalPrice, upgradesPrice, descriptionText, designThumbnail, upgradeThumbnail, plushThumbnail, submit, constructorTimezoneOptions };
}
