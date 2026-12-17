<template>
  <main class="landing">
    <div class="seasonal-banner">
      <div class="banner-content wrap">
        <p>{{ $t('Design-a-Budsie Gift') }}</p>
      </div>
    </div>
    <div class="offer-layout wrap">
      <header class="headline">
        <h1>{{ $t('The Most Creative Holiday Gift for Kiddos this Christmas!') }}</h1>
      </header>
      <MZoomGallery class="gallery" :images="images" :horizontal-thumbnails="true" :lazy-load-stage-image="false" fetch-priority-stage-image="high" />
      <div class="details">
        <ul class="facts">
          <li>{{ $t('A personalized email invitation for a parent or guardian') }}</li>
          <li>{{ $t('Guided character creation and drawing with the Budsies Character Creator') }}</li>
          <li>{{ $t('A real Budsie handmade from their design, prepaid and shipped to their home') }}</li>
        </ul>
        <GiftOffer :prices="usGift">
          <div class="rating">
            <ProductReviews :item="rating" /><a href="#reviews">{{ $t('Reviews for Budsies made from drawings') }}</a>
          </div>
        </GiftOffer>
      </div>
    </div>
    <GiftStory />
    <div class="wrap">
      <section id="reviews" class="reviews">
        <h2>{{ $t('Families love their Budsies') }}</h2>
        <p>{{ $t('Reviews for Budsies made from drawings') }}</p>
        <ProductReviews :item="reviews" />
      </section>
      <GiftQuestions :production-weeks="productionWeeks" />
      <div class="closing">
        <GiftOffer :prices="usGift" />
      </div>
    </div>
  </main>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted } from 'vue';
import { SearchQuery } from 'storefront-query-builder';
import { useStore } from '@vue-storefront/core/application-services';
import { emitPageRenderedEvent } from 'src/modules/shared';
import MZoomGallery from 'theme/components/molecules/m-zoom-gallery.vue';
import ProductReviews from 'theme/components/storyblok/ProductReviews.vue';
import { ProductReviewsWidget } from 'theme/components/storyblok/interfaces/product-reviews-widget.enum';
import { VOUCHER_SKU } from 'theme/helpers/gift-voucher';
import GiftStory from './design-a-budsie-gift/GiftStory.vue';
import GiftQuestions from './design-a-budsie-gift/GiftQuestions.vue';
import GiftOffer from './design-a-budsie-gift/GiftOffer.vue';
import { useGiftPrice } from './design-a-budsie-gift/use-gift-price';

const giftBudsieSku = 'giftVoucherBudsie_bundle';
export default defineComponent({
  name: 'DesignABudsieGiftLanding',
  components: { MZoomGallery, ProductReviews, GiftStory, GiftQuestions, GiftOffer },
  metaInfo: { title: 'Design-a-Budsie Gift' },
  async asyncData ({ store }) {
    const query = new SearchQuery().applyFilter({ key: 'sku', value: { in: [VOUCHER_SKU, giftBudsieSku] } });
    await store.dispatch('product/findProducts', { query, size: 2, options: { prefetchGroupProducts: false } });
  },
  setup () {
    const store = useStore();
    const products = computed(() => store.getters['product/getProductBySkuDictionary']);
    const voucher = computed(() => products.value?.[VOUCHER_SKU]);
    const { breakdown } = useGiftPrice(() => voucher.value);
    const usGift = computed(() => voucher.value && breakdown('us', 1));
    const productionWeeks = computed(() => {
      const days = products.value?.[giftBudsieSku]?.turnaround_time;
      return days > 0 ? Math.ceil(days / 7) : null;
    });
    onMounted(emitPageRenderedEvent);
    return { usGift, productionWeeks, rating: { widget: ProductReviewsWidget.PRODUCT_DETAIL_RATING, product_id: '11' }, reviews: { widget: ProductReviewsWidget.PRODUCT_REVIEWS, product_id: '11' } };
  },
  computed: {
    images () {
      return [
        ['hug.jpg', this.$t('An original drawing and a handmade Budsie')],
        ['creator.png', this.$t('The Budsies Character Creator')],
        ['reveal.png', this.$t('The gift invitation')],
        ['workshop.png', this.$t('The Budsie workshop')],
        ['artist.png', this.$t('A little artist with a Budsie')]
      ].map(([file, alt]) => {
        const path = `/assets/design-a-budsie-gift/${file}`;
        return { thumb: path, stage: path, big: path, alt: String(alt) };
      });
    }
  }
});
</script>

<style lang="scss" scoped>
@import '../components/gift-card-constructor/form';
.landing { @include constructor-colors; color: $constructor-text; }
.wrap { max-width: 960px; width: calc(100% - 32px); margin: auto; }
.seasonal-banner { --banner-height: clamp(88px, 17vw, 144px); --lights: clamp(24px, 5vw, 36px); height: var(--banner-height); padding-top: var(--lights); box-sizing: border-box; background: #11743d url('../assets/giftcards/christmas/hero-deco-mobile.avif') center top / calc(var(--lights) * 10) auto repeat-x; }
.banner-content { position: relative; height: 100%; display: grid; place-items: center; }
.banner-content p { position: relative; z-index: 1; margin: 0; color: white; font-weight: bold; text-align: center; font-size: clamp(17px, 4.7vw, 34px); }
.banner-content::before, .banner-content::after { content: ''; position: absolute; left: 0; height: 90%; aspect-ratio: 1.2; background: url('../assets/giftcards/christmas/hero-deco-desktop.avif') left bottom / 550% auto no-repeat; }
.banner-content::after { left: auto; right: 0; background-position: right bottom; }
.offer-layout { padding-top: 32px; display: grid; grid-template-columns: 1fr 1fr; column-gap: 40px; row-gap: 24px; }
.gallery { grid-column: 1; grid-row: 1 / span 2; }
.gallery.-horizontal ::v-deep ._thumbnails { margin-top: 12px; }
.headline { grid-column: 2; }
h1, h2 { margin: 0; font-weight: bold; }
h1 { font-size: 2.5rem; line-height: 1.1; }
.details { grid-column: 2; display: flex; flex-direction: column; gap: 32px; }
.facts { display: flex; flex-direction: column; gap: 12px; padding-left: 24px; margin: 0; }
.rating { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.rating ::v-deep .storyblok-product-reviews { margin: 0; }
.rating ::v-deep [data-fera-widget] { margin: 0; justify-content: center; }
.rating a { color: var(--gift-card-green); text-decoration: underline; }
.reviews { margin-top: 64px; scroll-margin-top: 130px; }
.reviews h2 { font-size: 2rem; }
.closing { max-width: 420px; margin: 0 auto 80px; }
@media (max-width: 767px) {
  .banner-content::before, .banner-content::after { height: 80%; }
  .offer-layout { display: flex; flex-direction: column; gap: 16px; padding-top: 20px; }
  .headline { text-align: center; }
  .gallery.-horizontal ::v-deep ._thumbnails { margin-top: 8px; }
  h1 { font-size: 1.875rem; }
  .details { gap: 24px; }
  .facts { gap: 8px; }
  .reviews { margin-top: 40px; }
}
</style>
