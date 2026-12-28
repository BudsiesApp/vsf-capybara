<template>
  <constructor-page :config="config">
    <template #hero="{ scheduling }">
      <gift-cards-hero class="_section" :scheduling="scheduling" />
    </template>

    <template #how-it-works="{ scheduling }">
      <gift-cards-how-it-works class="_section" :scheduling="scheduling" />
    </template>

    <template #reviews>
      <gift-cards-reviews class="_section" />
    </template>

    <template #faq="{ scheduling }">
      <gift-cards-faq class="_section" :scheduling="scheduling" />
    </template>
  </constructor-page>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import { addCacheTag } from '@vue-storefront/core/cache-tags';
import { htmlDecode } from '@vue-storefront/core/filters';
import ConstructorPage from 'src/modules/gift-card/components/constructor/ConstructorPage.vue';
import { petsiesConstructorConfig } from 'src/modules/gift-card/helpers/petsies-constructor-config';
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
      await loadConstructorProducts(store, petsiesConstructorConfig);
    } catch (_) {
      // Client displays loading failures.
      addCacheTag('no-cache');
    }
  },
  setup () {
    const store = useStore();
    const cardProduct = computed(() => store.getters['product/getProductBySkuDictionary']?.[giftCardSku]);

    return { config: petsiesConstructorConfig, cardProduct };
  }
});
</script>

<style lang="scss" scoped>
.gift-card-constructor {
  --gift-card-accent: var(--c-blue);
  --gift-card-underline: #8a8f9e;
}
</style>

<style lang="scss">
@each $family, $file in (
  MontserratExtraBold: 'Montserrat-ExtraBold',
  MontserratMediumItalic: 'Montserrat-MediumItalic',
  MontserratSemiBold: 'Montserrat-SemiBold',
  MontserratBold: 'Montserrat-Bold',
  MontserratRegular: 'Montserrat-Regular',
  PlayfairDisplaySemiBold: 'PlayfairDisplay-SemiBold',
  LaBelleAuroreRegular: 'LaBelleAurore-Regular'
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
