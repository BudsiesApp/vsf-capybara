<template>
  <section class="gift-cards-hero">
    <div class="_layout">
      <div class="_copy">
        <p class="_eyebrow">
          {{ $t('Petsies gift cards') }}
        </p>
        <SfHeading
          class="_title sf-heading--left sf-heading--no-underline"
          :level="1"
          :title="$t('For your favorite pet person')"
        />
        <p class="_sub">
          {{ $t('Your friend uploads their photos. We handcraft a plush of their pet.') }}
        </p>
        <p class="_delivery">
          {{ scheduling ? $t('Want something to wrap? Print your personalized gift card at home or order a photo print for pickup nearby. You can also send it by email in minutes or on the date you choose.') : $t('Want something to wrap? Print your personalized gift card at home or order a photo print for pickup nearby. You can also send it by email in minutes.') }}
        </p>
        <p class="_rating">
          <span class="_stars" aria-hidden="true">★★★★★</span>
          <strong>{{ $t('4.7 · 200,000+ happy Petsies customers') }}</strong>
        </p>
      </div>
      <div class="_art" aria-hidden="true">
        <div class="_photo">
          <BaseImage
            src="/assets/giftcards/christmas/hero-photo.avif"
            :aspect-ratio="1"
            alt=""
            :lazy="false"
            fetchpriority="high"
          />
        </div>
        <div class="_card">
          <BaseImage
            class="_card-image"
            src="/assets/giftcards/christmas/hero-card.avif"
            :aspect-ratio="3 / 2"
            alt=""
            :lazy="false"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';

export default defineComponent({
  name: 'GiftCardsHero',
  components: {
    SfHeading,
    BaseImage
  },
  props: {
    // Delivery on a chosen date is promised only where the store's settings offer it.
    scheduling: {
      type: Boolean,
      default: false
    }
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.gift-cards-hero {
  box-sizing: border-box;
  min-height: 18.75rem;
  padding: 3.5rem var(--spacer-base);
  overflow: hidden;
  background: $constructor-navy url('../../assets/giftcards/christmas/hero-background-desktop.avif') center top / cover no-repeat;
  color: var(--c-white);

  ._layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 22rem;
    column-gap: 1.3125rem;
    align-items: center;
    max-width: $constructor-max-width;
    margin: 0 auto;
  }

  ._eyebrow {
    margin: 0;
    color: var(--_c-blue-primary);
    font-size: 0.75rem;
    font-weight: var(--font-bold);
    letter-spacing: 0.15em;
    text-transform: uppercase;
  }

  ._title {
    --heading-padding: 0;
    --heading-title-color: var(--c-white);
    --heading-title-font-size: 2.5rem;
    --heading-title-font-weight: var(--font-bold);

    margin-top: 0.5rem;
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

  ._rating {
    color: $constructor-star;
  }

  ._art {
    position: relative;
    justify-self: end;
    width: 100%;
    aspect-ratio: 22 / 17;
  }

  // The sources are the bare photo and card; the frame, tilt and shadow are drawn here.
  ._photo {
    position: absolute;
    top: 0;
    left: 0;
    width: 66%;
    padding: 5px;
    background: $constructor-cream;
    transform: rotate(-2deg);
  }

  ._card {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 58%;
    transform: rotate(3deg);
  }

  // The shadow of the Figma card (0 12px 26px, 45%) belongs to the picture itself.
  ._card-image {
    box-shadow: 0 0.75rem 1.625rem rgba(0, 26, 46, 0.45);
  }

  @include for-mobile {
    min-height: 0;
    padding: 2.5rem var(--spacer-base) var(--spacer-lg);
    background-image: url('../../assets/giftcards/christmas/hero-background-mobile.avif');

    ._layout {
      grid-template-columns: minmax(0, 1fr) 6.5rem;
      column-gap: 0.75rem;
      align-items: start;
    }

    ._title {
      --heading-title-font-size: 1.75rem;

      text-wrap: balance;
    }

    ._sub {
      font-size: 0.9375rem;
    }

    // Mobile shows the photo only; the card artwork would crowd the copy.
    ._art {
      width: 100%;
      aspect-ratio: auto;
    }

    ._photo {
      position: static;
      width: 100%;
      padding: 3px;
    }

    ._card {
      display: none;
    }
  }
}
</style>
