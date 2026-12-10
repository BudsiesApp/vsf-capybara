import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { SearchQuery } from 'storefront-query-builder';
import { useI18n, useRouter, useStore } from '@vue-storefront/core/application-services';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { ProductPrice } from '@vue-storefront/core/helpers/price';
import { htmlDecode } from '@vue-storefront/core/filters';
import { getThumbnailPath, PriceHelper } from '@vue-storefront/core/helpers';
import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { GET_ACTIVE_CURRENCY, GET_CURRENCY_EXCHANGE_RATE } from 'src/modules/currency';
import { PERSISTED_CUSTOMER_FIRST_NAME, PERSISTED_CUSTOMER_LAST_NAME } from 'src/modules/persisted-customer-data';
import {
  adaptConstructorProduct,
  constructorValuation,
  constructorUpgradeSkus,
  getCatalogPrice
} from 'src/modules/gift-card/helpers/constructor-catalog';
import { adaptGiftCardImage, makeConstructorCardOptions } from 'src/modules/gift-card/helpers/amasty-contract';
import { constructorCoverage } from 'src/modules/gift-card/helpers/constructor-coverage';
import {
  ConstructorPlush,
  coverageCountryPhrases,
  shippingCountries
} from 'src/modules/gift-card/helpers/constructor-shipping';
import {
  ConstructorTimezoneOption,
  normalizeConstructorTimezone
} from 'src/modules/gift-card/helpers/constructor-timezones';
import { GiftCardImage } from 'src/modules/gift-card/types/GiftCardImage';
import ServerError from 'src/modules/shared/types/server-error';
import { wholeUnit } from 'src/modules/gift-card/helpers/constructor-money';
import { ShippingAndTaxRatesEntry } from 'src/modules/gift-card/types/GiftCardState';

const countries: { code: string; name: string }[] = require('@vue-storefront/i18n/resource/countries.json');
const giftCardSku = 'am_gift_card';
export type PlushSkus = Record<ConstructorPlush, { bundle: string; shipping: string }>;

export async function loadConstructorProducts (store: any, plushSkus: PlushSkus): Promise<void> {
  const skus = [
    ...new Set([giftCardSku, ...Object.values(plushSkus).map(skus => skus.bundle), ...Object.values(constructorUpgradeSkus).flat()])
  ];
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
  const giftCardSettings = computed<{ deliveryTime: string; timezones: ConstructorTimezoneOption[] } | undefined>(() =>
    store.getters['backend-settings/getSettingByCompositeKey']('giftCard')
  );
  const constructorTimezoneOptions = computed(() => giftCardSettings.value?.timezones || []);
  const scheduled = ref(constructorTimezoneOptions.value.length > 0);
  const timezone = ref('');
  const deliveryTime = computed(() => {
    const settings = giftCardSettings.value;
    if (!constructorTimezoneOptions.value.length) {
      return '';
    }
    const [hour, minute] = settings.deliveryTime.split(':').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'UTC'
    }).format(new Date(Date.UTC(2000, 0, 1, hour, minute)));
  });
  const submitting = ref(false);
  const products = computed<Record<string, Product>>(() => store.getters['product/getProductBySkuDictionary'] || {});
  const prices = computed<Record<string, ProductPrice>>(() =>
    Object.values(products.value).reduce<Record<string, ProductPrice>>((result, product) => {
      const price = getCatalogPrice(product);
      if (price && product.id != null) {
        result[product.id] = price;
      }
      return result;
    }, {})
  );
  const itemFor = (kind: ConstructorPlush) =>
    adaptConstructorProduct(kind, products.value[plushSkus[kind].bundle], products.value, prices.value);
  const item = computed(() => itemFor(plush.value));
  const cardProduct = computed(() => products.value[giftCardSku]);
  const designs = computed(() =>
    ((cardProduct.value?.gift_card_images_data || []) as GiftCardImage[]).map(adaptGiftCardImage)
  );
  watch(
    designs,
    list => {
      if (!list.some(image => image.id === designId.value)) {
        designId.value = list[0]?.id;
      }
    },
    { immediate: true }
  );
  const selectedDesign = computed(() => designs.value.find(image => image.id === designId.value));
  const ready = computed(() => !!item.value && !!cardProduct.value && !!selectedDesign.value);
  const ratesEntry = computed<ShippingAndTaxRatesEntry | undefined>(() =>
    store.getters['giftCard/shippingAndTaxRates'][`${plushSkus[plush.value].shipping}:${country.value}`]);
  const ratesStatus = computed(() => {
    const entry = ratesEntry.value;
    if (!entry || entry.status === 'loading') return 'loading';
    if (entry.status === 'failed') return 'failed';
    return entry.rates.prices[quantity.value] === null ? 'unavailable' : 'ready';
  });
  const valuation = computed(() => {
    const entry = ratesEntry.value;
    if (!item.value || !entry || entry.status !== 'loaded') return undefined;
    const shipping = entry.rates.prices[quantity.value];
    if (shipping === null) return undefined;
    return constructorValuation(item.value, quantity.value, upgradesEnabled.value, shipping,
      entry.rates.goodsTaxRate, entry.rates.shippingTaxRate);
  });
  const amount = computed(() => valuation.value === undefined ? undefined : valuation.value.value * 100);
  const countryOptions = countries.filter(option => shippingCountries.includes(option.code));
  const coverage = computed(() =>
    constructorCoverage(
      quantity.value,
      plush.value,
      upgradesEnabled.value ? item.value?.upgrades.map(upgrade => upgrade.option.name || '') || [] : [],
      country.value,
      countryOptions.find(option => option.code === country.value)?.name || '',
      translate
    )
  );
  const formatDisplay = (usd: number) => PriceHelper.formatPrice(
    usd * store.getters[GET_CURRENCY_EXCHANGE_RATE], store.getters[GET_ACTIVE_CURRENCY].symbol
  );
  const formatCents = (usd: number) => formatDisplay(wholeUnit(usd));
  const finalPrice = (price: { regular: number; special: number | null }) => price.special ?? price.regular;
  const upgradesPrice = computed(() =>
    (item.value?.upgrades || []).reduce((sum, upgrade) => sum + wholeUnit(finalPrice(upgrade.price)), 0)
  );
  const upgradesRegularAmount = computed(() => {
    const upgrades = item.value?.upgrades || [];
    return upgrades.some(upgrade => upgrade.price.special !== null)
      ? formatDisplay(upgrades.reduce((sum, upgrade) => sum + wholeUnit(upgrade.price.regular), 0)) : '';
  });
  const descriptionText = (description?: string) =>
    htmlDecode((description || '').replace(/<[^>]*>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
  const upgradeThumbnail = (image: string) =>
    /^https?:\/\//.test(image) ? image : getThumbnailPath(image, 210, 210, '');
  const plushThumbnail = (image: string) => getThumbnailPath(image, 240, 240, 'product');

  const formattedAmount = computed(() => {
    if (!valuation.value) return '';
    return formatDisplay(valuation.value.value);
  });
  const plushOptions = computed(() =>
    (['budsie', 'selfie'] as ConstructorPlush[]).map(id => {
      const catalogItem = itemFor(id);
      return {
        id,
        name: id === 'budsie' ? 'Budsie' : 'Selfie',
        caption: translate(id === 'budsie' ? 'from a drawing' : 'from a photo'),
        description: translate(id === 'budsie'
          ? 'Turn your own drawings & art into plush.' : 'Celebrate your loved ones with our custom dolls.'),
        image: catalogItem?.product.image ? plushThumbnail(catalogItem.product.image) : undefined,
        regular: catalogItem && catalogItem.price.special !== null ? formatCents(catalogItem.price.regular) : undefined,
        price: catalogItem ? formatCents(finalPrice(catalogItem.price)) : undefined
      };
    })
  );
  const upgradeOptions = computed(() =>
    (item.value?.upgrades || []).map(upgrade => ({
      sku: upgrade.option.sku,
      name: upgrade.option.name,
      image: upgrade.option.thumbnailUrl ? upgradeThumbnail(upgrade.option.thumbnailUrl) : undefined,
      description: descriptionText(upgrade.option.description),
      regular: upgrade.price.special !== null ? formatCents(upgrade.price.regular) : undefined,
      price: formatCents(finalPrice(upgrade.price))
    }))
  );
  const summaryRows = computed(() => {
    if (!item.value) {
      return [];
    }
    const multiple = quantity.value > 1;
    const label = (name: string) => multiple
      ? translate('{quantity} × {name}', { quantity: String(quantity.value), name }) : name;
    const each = (value: number) => multiple ? translate('{price} each', { price: formatCents(value) }) : '';
    const phrase = coverageCountryPhrases[country.value];
    const destination = phrase
      ? translate(phrase) : countryOptions.find(option => option.code === country.value)?.name || '';
    return [
      {
        key: 'plush',
        label: label(plush.value === 'budsie' ? 'Budsie' : 'Selfie'),
        detail: each(finalPrice(item.value.price)),
        regular: item.value.price.special !== null ? formatDisplay(wholeUnit(item.value.price.regular) * quantity.value) : '',
        amount: formatDisplay(wholeUnit(finalPrice(item.value.price)) * quantity.value)
      },
      ...(upgradesEnabled.value
        ? item.value.upgrades.map(upgrade => ({
            key: upgrade.option.sku,
            label: label(upgrade.option.name),
            detail: each(finalPrice(upgrade.price)),
            regular: upgrade.price.special !== null ? formatDisplay(wholeUnit(upgrade.price.regular) * quantity.value) : '',
            amount: formatDisplay(wholeUnit(finalPrice(upgrade.price)) * quantity.value)
          }))
        : []),
      ...(ratesStatus.value === 'ready' || ratesStatus.value === 'loading' ? [{
        key: 'shipping', label: translate('Standard shipping'), amount: valuation.value ? formatCents(valuation.value.shipping) : '—',
        detail: translate(multiple ? '{quantity} plushies, to {country}' : 'To {country}', {
          quantity: String(quantity.value), country: destination
        }), regular: ''
      },
      ...(ratesStatus.value === 'loading' || (valuation.value?.tax || 0) > 0
        ? [{ key: 'tax', label: translate('Tax'), amount: valuation.value ? formatCents(valuation.value.tax) : '—', detail: '', regular: '' }] : []),
      { key: 'total', label: translate('Gift Card Value'), amount: formattedAmount.value || '—', detail: '', regular: '' }] : [])
    ];
  });

  const updateSender = () => {
    sender.value = store.getters['user/isLoggedIn']
      ? [store.getters[PERSISTED_CUSTOMER_FIRST_NAME], store.getters[PERSISTED_CUSTOMER_LAST_NAME]]
          .filter(Boolean)
          .join(' ')
          .trim()
      : '';
  };
  const events = ['session-after-started', 'user-after-loggedin', 'user-after-logout'];
  onMounted(() => {
    const loadRates = () => Object.values(plushSkus).forEach(({ shipping: sku }) => {
      store.dispatch('giftCard/loadShippingAndTaxRates', { sku, countryId: country.value });
    });
    loadRates();
    watch(country, loadRates);
    timezone.value = normalizeConstructorTimezone(
      constructorTimezoneOptions.value,
      Intl.DateTimeFormat().resolvedOptions().timeZone
    );
    updateSender();
    events.forEach(event => EventBus.$on(event, updateSender));
  });
  onBeforeUnmount(() => events.forEach(event => EventBus.$off(event, updateSender)));

  async function submit () {
    if (
      submitting.value || !ready.value || !item.value || !cardProduct.value || amount.value === undefined || !designId.value
    ) {
      return;
    }
    submitting.value = true;
    try {
      const options = makeConstructorCardOptions({
        imageId: designId.value,
        amountCents: amount.value,
        sender: sender.value.trim(),
        recipient: recipient.value.trim(),
        email: email.value,
        message: message.value,
        scheduled: scheduled.value,
        timezone: timezone.value,
        year: new Date().getFullYear()
      });
      const productToAdd = {
        ...cardProduct.value,
        qty: 1,
        product_option: {
          extension_attributes: {
            am_giftcard_options: options,
            budsies_gift_card_builder_choices: {
              product_sku: plushSkus[plush.value].bundle,
              quantity: quantity.value,
              upgrade_codes: upgradesEnabled.value
                ? item.value.upgrades.map(upgrade => upgrade.option.sku as string)
                : [],
              shipping_country: country.value
            }
          }
        }
      };
      const diffLog = await store.dispatch('cart/addItem', { productToAdd });
      // Local validation and the stock check reject the card with an error notification instead of throwing.
      const rejections = (diffLog?.clientNotifications || []).filter(notification => notification.type === 'error');

      if (rejections.length) {
        await Promise.all(rejections.map(notification => store.dispatch('notification/spawnNotification', notification)));
        return;
      }

      await router.push(localizedRoute({ name: 'detailed-cart' }));
    } catch (error) {
      // The cart request already reported a server rejection.
      if (error instanceof ServerError) {
        return;
      }
      await store.dispatch('notification/spawnNotification', {
        type: 'danger',
        message: translate('Unable to add the gift card. Please try again.'),
        action1: { label: translate('OK') }
      });
    } finally {
      submitting.value = false;
    }
  }

  return {
    step,
    plush,
    quantity,
    country,
    upgradesEnabled,
    designId,
    recipient,
    email,
    sender,
    message,
    scheduled,
    timezone,
    submitting,
    item,
    cardProduct,
    designs,
    selectedDesign,
    ready,
    ratesStatus,
    canContinue: computed(() => ready.value && ratesStatus.value === 'ready'),
    amount,
    countryOptions,
    coverage,
    formatCents,
    upgradesPrice: computed(() => formatDisplay(upgradesPrice.value)),
    upgradesRegularAmount,
    shippingAmount: computed(() => valuation.value ? formatCents(valuation.value.shipping) : ''),
    submit,
    constructorTimezoneOptions,
    deliveryTime,
    formattedAmount,
    plushOptions,
    upgradeOptions,
    summaryRows
  };
}
