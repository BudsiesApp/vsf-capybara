<template>
  <section class="gift-cards-reviews">
    <div class="_header">
      <div>
        <SfHeading
          class="_title sf-heading--left sf-heading--no-underline"
          :level="2"
          :title="$t('Families love their Budsies')"
        />
        <p class="_rating">
          <strong>4.7</strong>
          <span class="_stars" aria-hidden="true">★★★★★</span>
          <strong>· {{ $t('Thousands of reviews') }}</strong>
        </p>
      </div>
      <router-link class="_all-reviews" :to="localizedRoute('/reviews/')">
        {{ $t('Read all reviews →') }}
      </router-link>
    </div>
    <StoryblokReviews class="_carousel" :item="carousel" />
  </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import StoryblokReviews from 'theme/components/storyblok/Reviews.vue';
import { ReviewsData } from 'theme/components/storyblok/interfaces/reviews-data.interface';
import { ReviewsWidget } from 'theme/components/storyblok/interfaces/reviews-widget.enum';

const carousel: Pick<ReviewsData, '_uid' | 'widget'> = {
  _uid: 'gift-cards-reviews-carousel',
  widget: ReviewsWidget.TESTIMONIAL_CAROUSEL
};

export default defineComponent({
  name: 'GiftCardsReviews',
  components: {
    SfHeading,
    StoryblokReviews
  },
  setup () {
    return { carousel, localizedRoute };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$review-star: #f5b301;

.gift-cards-reviews {
  padding: 5rem 0 1.5rem;

  ._header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--spacer-sm);
    max-width: $constructor-max-width;
    margin: 0 auto;
    padding: 0 var(--spacer-base);
  }

  ._title {
    --heading-padding: 0;
    --heading-title-color: #{$constructor-text};
    --heading-title-font-size: 2.75rem;
    --heading-title-font-weight: var(--font-bold);
  }

  ._rating {
    margin: 0.5rem 0 0;
    color: $constructor-text;
    font-size: 1.0625rem;
    line-height: 1.34;

    strong {
      font-weight: var(--font-bold);
    }
  }

  ._stars {
    color: $review-star;
  }

  ._all-reviews {
    flex: none;
    color: var(--gift-card-green);
    font-size: 1.0625rem;
    font-weight: var(--font-bold);
    line-height: 1.34;
    text-decoration: none;
  }

  ._carousel {
    margin-top: 1.5rem;
  }

  @include for-mobile {
    padding-top: 2.5rem;

    ._header {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.5rem;
    }

    ._title {
      --heading-title-font-size: 2.125rem;
    }

    ._rating,
    ._all-reviews {
      font-size: 0.9375rem;
    }
  }

  // Fera shows one review below 576px. Only that review should size the row.
  @media (max-width: 575px) {
    padding-bottom: 0;

    ._carousel {
      margin-top: 0;

      ::v-deep .fera-slider-slides:has(.glide__slide--active) > .fera-slider-slide:not(.glide__slide--active) {
        contain: size;
        align-self: stretch;
      }
    }
  }
}
</style>
