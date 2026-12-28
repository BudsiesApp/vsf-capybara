<template>
  <constructor-page :config="config">
    <template #hero="{ scheduling }">
      <gift-cards-hero class="_section" :scheduling="scheduling" />
    </template>

    <template #how-it-works>
      <gift-cards-how-it-works class="_section" />
    </template>

    <template #reviews>
      <gift-cards-reviews class="_section" />
    </template>

    <template #faq>
      <gift-cards-faq class="_section" :production-weeks="productionWeeks" />
    </template>
  </constructor-page>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import { addCacheTag } from '@vue-storefront/core/cache-tags';
import { htmlDecode } from '@vue-storefront/core/filters';
import ConstructorPage from 'src/modules/gift-card/components/constructor/ConstructorPage.vue';
import { budsiesConstructorConfig } from 'src/modules/gift-card/helpers/budsies-constructor-config';
import { constructorBundleSkus } from 'src/modules/gift-card/helpers/constructor-labels';
import { giftCardSku, loadConstructorProducts } from 'src/modules/gift-card/helpers/load-constructor-products';
import GiftCardsHero from 'theme/components/gift-card-constructor/GiftCardsHero.vue';
import GiftCardsHowItWorks from 'theme/components/gift-card-constructor/GiftCardsHowItWorks.vue';
import GiftCardsReviews from 'theme/components/gift-card-constructor/GiftCardsReviews.vue';
import GiftCardsFaq from 'theme/components/gift-card-constructor/GiftCardsFaq.vue';

export default defineComponent({
  name: 'GiftCardConstructorPage',
  components: {
    ConstructorPage,
    GiftCardsHero,
    GiftCardsHowItWorks,
    GiftCardsReviews,
    GiftCardsFaq
  },
  metaInfo (this: { cardProduct?: { name?: string; meta_title?: string; meta_description?: string } }) {
    const product = this.cardProduct;
    return {
      title: htmlDecode(product?.meta_title || product?.name || ''),
      meta: product?.meta_description
        ? [
          {
            vmid: 'description',
            name: 'description',
            content: htmlDecode(product.meta_description)
          }
        ]
        : []
    };
  },
  async asyncData ({ store }) {
    try {
      await loadConstructorProducts(store, budsiesConstructorConfig);
    } catch (_) {
      // Client displays loading failures.
      addCacheTag('no-cache');
    }
  },
  setup () {
    const store = useStore();
    const products = computed(() => store.getters['product/getProductBySkuDictionary'] || {});
    const cardProduct = computed(() => products.value[giftCardSku]);
    const productionWeeks = computed(() => {
      const budsie = products.value[constructorBundleSkus.budsie]?.turnaround_time;
      const selfie = products.value[constructorBundleSkus.selfie]?.turnaround_time;
      if (!budsie || !selfie) return null;
      return { budsie: Math.ceil(budsie / 7), selfie: Math.ceil(selfie / 7) };
    });

    return { config: budsiesConstructorConfig, cardProduct, productionWeeks };
  }
});
</script>

<style lang="scss" scoped>
@import '../components/gift-card-constructor/form';

// The shared constructor reads its brand colors from these properties.
.gift-card-constructor {
  --gift-card-green: #10743c;
  --gift-card-accent: var(--gift-card-green);
  --gift-card-underline: #8f967f;
  --gift-card-muted: #{$constructor-muted};
  --gift-card-navy: #{$constructor-navy};
  --gift-card-selected-background: #f3f6eb;
  --gift-card-control-border: #747683;
  --gift-card-title-color: #{$constructor-text};
  --widget-error-message-color: var(--c-danger);
}
</style>

<style lang="scss">
@each $family, $file in (
  MontserratExtraBold: 'Montserrat-ExtraBold',
  MontserratMediumItalic: 'Montserrat-MediumItalic',
  MontserratSemiBold: 'Montserrat-SemiBold',
  MontserratBold: 'Montserrat-Bold'
) {
  @font-face {
    font-family: $family;
    font-style: normal;
    font-weight: normal;
    src: url('/assets/fonts/gift-card/#{$file}.woff2') format('woff2');
    font-display: block;
  }
}
</style>
