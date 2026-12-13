<template>
  <section class="gift-cards-hero">
    <div class="_layout">
      <div class="_copy">
        <SfHeading
          class="_title sf-heading--left sf-heading--no-underline"
          :level="1"
          :title="$t('Give the gift of imagination!')"
        />
        <p class="_sub">
          {{ $t('Turn any drawing or photo into a one-of-a-kind, huggable plushie.') }}
        </p>
        <p class="_delivery desktop-only">
          {{ $t('Last-minute gift? It arrives by email in minutes, or right on Christmas morning. Your little artist creates whenever inspiration strikes, and every plushie is made by hand after that.') }}
        </p>
        <p class="_rating desktop-only">
          <span class="_stars" aria-hidden="true">★★★★★</span>
          <strong>{{ $t('4.7 average rating · 200,000+ one-of-a-kind plushies made') }}</strong>
        </p>
        <p class="_rating mobile-only">
          <span aria-hidden="true">★★★★★</span>
          {{ $t('4.7 · 200,000+ plushies') }}
        </p>
      </div>
      <span class="_photo" aria-hidden="true" />
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfHeading } from '@storefront-ui/vue';

export default defineComponent({
  name: 'GiftCardsHero',
  components: {
    SfHeading
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$hero-star: #faeb63;

.gift-cards-hero {
  box-sizing: border-box;
  min-height: 18.75rem;
  padding: 3.5rem var(--spacer-base) 0.75rem;
  overflow: hidden;
  background: var(--gift-card-green) url('../../assets/giftcards/christmas/hero-deco-desktop.avif') center top / 90rem auto no-repeat;
  color: var(--c-white);

  ._layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 19.125rem;
    column-gap: 1.3125rem;
    align-items: center;
    max-width: $constructor-max-width;
    margin: 0 auto;
  }

  ._title {
    --heading-padding: 0;
    --heading-title-color: var(--c-white);
    --heading-title-font-size: 2.5rem;
    --heading-title-font-weight: var(--font-bold);
  }

  p {
    margin: 0.625rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.35;
  }

  ._sub {
    font-size: 1.25rem;
  }

  strong {
    font-weight: var(--font-bold);
  }

  ._stars {
    color: $hero-star;
  }

  ._photo {
    justify-self: end;
    width: 15.625rem;
    max-width: 100%;
    aspect-ratio: 1;
    background: url('../../assets/giftcards/christmas/hero-photo.avif') center / contain no-repeat;
  }

  @include for-mobile {
    min-height: 0;
    padding: 4rem var(--spacer-base) var(--spacer-lg);
    background-image: url('../../assets/giftcards/christmas/hero-deco-mobile.avif');
    background-position: left top;
    background-size: 100% auto;

    ._layout {
      grid-template-columns: minmax(0, 1fr) 8.125rem;
      column-gap: 0.6875rem;
    }

    ._title {
      --heading-title-font-size: 1.75rem;

      text-wrap: balance;
    }

    p {
      margin-top: 0.5rem;
    }

    ._sub {
      font-size: 0.9375rem;
    }

    ._rating {
      color: $hero-star;
      font-size: 0.875rem;
      font-weight: var(--font-bold);
      text-wrap: balance;
    }

    ._photo {
      justify-self: start;
      width: 10.125rem;
      max-width: none;
    }
  }

  @media (max-width: 575px) {
    padding-right: 0;

    ._layout {
      // Reserve enough room for “imagination!” and the gap beside it.
      grid-template-columns: minmax(0, 1fr) min(12rem, 100% - 11.5rem);
      column-gap: 0.25rem;
    }

    ._photo {
      width: 100%;
    }
  }
}
</style>
