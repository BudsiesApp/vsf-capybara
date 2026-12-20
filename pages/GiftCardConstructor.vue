<template>
  <constructor-page :config="config">
    <template #hero>
      <gift-cards-hero class="_section" />
    </template>

    <template #promotion>
      <section v-if="kitAvailable" class="_kit">
        <img v-if="kitImage" class="_kit-image" :src="kitImage" :alt="$t('Creativity Kit').toString()">
        <div class="_kit-copy">
          <h2 class="_kit-title">
            {{ $t('Want something to unwrap under the tree?') }}
          </h2>
          <p class="_kit-text">
            {{ $t('Our Creativity Kit gift box comes with crayons, a sketchpad, a storybook and a Budsie voucher — and still ships in time for Christmas (US).') }}
          </p>
          <router-link class="_kit-link" :to="localizedRoute('/gift-box/')">
            {{ $t('Shop the Creativity Kit →') }}
          </router-link>
        </div>
      </section>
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
import { computed, defineComponent, onMounted, ref } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import { htmlDecode } from '@vue-storefront/core/filters';
import { getThumbnailPath } from '@vue-storefront/core/helpers';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import ConstructorPage from 'src/modules/gift-card/components/constructor/ConstructorPage.vue';
import { budsiesConstructorConfig } from 'src/modules/gift-card/helpers/budsies-constructor-config';
import { constructorBundleSkus } from 'src/modules/gift-card/helpers/constructor-labels';
import { creativityKitInSeason } from 'src/modules/gift-card/helpers/constructor-timezones';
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
    const kitAvailable = ref(false);
    onMounted(() => {
      kitAvailable.value = creativityKitInSeason(new Date());
    });
    // The kit bundle has no base image; its product page shows the first gallery image.
    const kitImage = computed(() => {
      const kit = products.value[budsiesConstructorConfig.kitSku as string];
      const image = kit?.image && kit.image !== 'no_selection' ? kit.image : kit?.media_gallery?.[0]?.image;
      return image ? getThumbnailPath(image, 264, 264, 'product') : '';
    });

    return { config: budsiesConstructorConfig, cardProduct, productionWeeks, kitAvailable, kitImage, localizedRoute };
  }
});
</script>

<style lang="scss" scoped>
@import '../components/gift-card-constructor/form';

$kit-image-size: 8.25rem;
$kit-image-mobile-size: 5.25rem;
$kit-background: #fff6e4;
$kit-border: #f1dfbd;

// The shared constructor reads its brand colors from these properties. Rules that reach into it
// repeat the class so they outrank the constructor's own scoped rules.
.gift-card-constructor {
  --gift-card-green: #10743c;
  --gift-card-accent: var(--gift-card-green);
  --gift-card-underline: #8f967f;
  --gift-card-muted: #{$constructor-muted};
  --gift-card-navy: #{$constructor-navy};
  --gift-card-selected-background: #f3f6eb;
  --gift-card-control-border: #747683;
  --widget-error-message-color: var(--c-danger);
  --mobile-sticky-bar-height: 5rem;

  &.gift-card-constructor {
    ::v-deep ._step-title {
      --heading-title-color: #{$constructor-text};
    }

    ::v-deep ._products {
      gap: 1.25rem;
    }

    ::v-deep ._products-group + ._products-group {
      gap: 1.25rem;
      margin-top: 1.25rem;

      ._product-option {
        grid-column: 1 / -1;
      }
    }

    ::v-deep ._other-title {
      padding-top: 0.875rem;
      border-top: 1px solid $constructor-divider-light;
    }

    ::v-deep ._product-price {
      margin-top: 0;
      padding-top: 0;
    }
  }

  ._kit {
    display: flex;
    align-items: center;
    gap: var(--spacer-lg);
    padding: 1.25rem var(--spacer-lg);
    border: 1px solid $kit-border;
    border-radius: 12px;
    background: $kit-background;
  }

  ._kit-image {
    flex: none;
    width: $kit-image-size;
    height: $kit-image-size;
    object-fit: contain;
    border-radius: 8px;
    background: var(--c-white);
  }

  ._kit-copy {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  ._kit-title {
    margin: 0;
    color: $constructor-text;
    font-size: 1.1875rem;
    font-weight: var(--font-bold);
  }

  ._kit-text {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.9375rem;
  }

  ._kit-link {
    color: var(--gift-card-accent);
    font-weight: var(--font-bold);
  }

  @include for-mobile {
    &.gift-card-constructor {
      ::v-deep ._products {
        gap: 0.625rem;
      }

      ::v-deep ._mobile-bar {
        height: auto;
        gap: var(--spacer-base);
        padding: var(--spacer-sm) var(--spacer-base);
      }

      ::v-deep ._bar-action {
        min-width: 10.5rem;
      }
    }

    ._kit {
      gap: 0.875rem;
      padding: 0.875rem;
    }

    ._kit-image {
      width: $kit-image-mobile-size;
      height: $kit-image-mobile-size;
    }

    ._kit-title {
      font-size: 1rem;
    }

    ._kit-text {
      font-size: 0.8125rem;
    }

    ._kit-link {
      font-size: 0.875rem;
    }
  }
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
