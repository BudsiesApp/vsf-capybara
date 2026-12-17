<template>
  <section class="gift-cards-how-it-works">
    <p class="_eyebrow">
      {{ $t('How it works') }}
    </p>
    <SfHeading
      class="_title sf-heading--no-underline"
      :level="2"
      :title="$t('From a favorite photo to a familiar face')"
    />
    <ol class="_steps">
      <li v-for="(step, index) in steps" :key="step.image" class="_step">
        <div class="_media">
          <BaseImage
            class="_image"
            :src="`/assets/giftcards/christmas/${step.image}.avif`"
            :aspect-ratio="696 / 536"
            alt=""
            aria-hidden="true"
          />
          <span class="_number" aria-hidden="true">{{ index + 1 }}</span>
        </div>
        <SfHeading class="_step-title sf-heading--no-underline" :level="3" :title="$t(step.title)" />
        <p class="_step-text">
          {{ $t(step.text) }}
        </p>
      </li>
    </ol>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import BaseImage from 'src/modules/budsies/components/BaseImage.vue';

export default defineComponent({
  name: 'GiftCardsHowItWorks',
  components: {
    SfHeading,
    BaseImage
  },
  props: {
    // Choosing a delivery date is promised only where the store's settings offer it.
    scheduling: {
      type: Boolean,
      default: false
    }
  },
  setup (props) {
    const steps = computed(() => [
      {
        image: 'step-send',
        title: 'You send a gift card',
        text: props.scheduling
          ? 'Pick a design, write a note and choose when we should email the card.'
          : 'Pick a design, write a note and we’ll email the card right after checkout.'
      },
      {
        image: 'step-photo',
        title: 'Your friend picks a photo',
        text: 'A favorite pet photo is all it takes to get started. The gift card code goes in at checkout.'
      },
      {
        image: 'step-plush',
        title: 'We make the plush',
        text: 'Our artists handcraft a plush with the little details your friend would recognize anywhere.'
      }
    ]);

    return { steps };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.gift-cards-how-it-works {
  padding: 4.5rem var(--spacer-base) 4.375rem;
  overflow: hidden;
  background: $constructor-cream;
  text-align: center;

  ._eyebrow {
    margin: 0;
    color: $constructor-link;
    font-size: 0.75rem;
    font-weight: var(--font-bold);
    letter-spacing: 0.15em;
    text-transform: uppercase;
  }

  ._title {
    --heading-padding: 0;
    --heading-title-color: var(--gift-card-accent);
    --heading-title-font-size: 2.5rem;
    --heading-title-font-weight: var(--font-bold);

    margin: 0.5rem 0 2rem;
  }

  ._steps {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.875rem;
    max-width: $constructor-max-width;
    margin: 0 auto;
    padding: 0;
    list-style: none;
  }

  ._step {
    text-align: left;
  }

  ._media {
    position: relative;
  }

  ._image {
    display: block;
    overflow: hidden;
    background: var(--c-white);
    box-shadow: 0 0.625rem 1.5rem rgba(0, 26, 46, 0.14);
  }

  ._number {
    position: absolute;
    bottom: 0;
    left: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: content-box;
    width: 3.5rem;
    height: 3.5rem;
    transform: translateY(50%);
    border: 0.25rem solid var(--c-white);
    border-radius: 50%;
    background: var(--gift-card-accent);
    box-shadow: 0 0.25rem 0.625rem rgba(0, 26, 46, 0.2);
    color: var(--c-white);
    font-size: 1.375rem;
    font-weight: var(--font-bold);
    line-height: 1;
  }

  ._step-title {
    --heading-padding: 0;
    --heading-text-align: left;
    --heading-title-color: var(--gift-card-accent);
    --heading-title-font-size: 1.125rem;
    --heading-title-font-weight: var(--font-bold);

    margin: 3rem 0 0;
  }

  ._step-text {
    margin: 0.5rem 0 0;
    color: $constructor-muted;
    font-size: 0.9375rem;
    line-height: 1.35;
  }

  @include for-mobile {
    padding: 3rem 1rem;

    ._eyebrow {
      line-height: 1rem;
    }

    ._title {
      --heading-title-font-size: 1.5rem;
      --heading-title-font-line-height: 2rem;

      margin: 0.375rem 0.5rem 2rem;
    }

    ._steps {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
      max-width: 25rem;
    }

    ._step {
      position: relative;
      padding-left: 3.5rem;

      &:not(:last-child) {
        padding-bottom: 0.75rem;

        ._step-text {
          min-height: 3lh;
        }

        &::before {
          position: absolute;
          top: 1.25rem;
          bottom: -1.25rem;
          left: calc(1.25rem - 1px);
          width: 2px;
          background: repeating-linear-gradient(#43c5e4 0 10px, transparent 10px 15px);
          content: '';
        }
      }
    }

    ._media {
      aspect-ratio: 287 / 200;
    }

    ._image {
      position: absolute;
      inset: 0;
      height: 100%;
      box-shadow: 0 0.5rem 1rem rgba(0, 26, 46, 0.12);
    }

    // The three desktop exports have different white margins around the artwork.
    ._image ::v-deep img {
      transform: translateY(-2.5%) scale(1.02);
    }

    ._step:nth-child(2) ._image ::v-deep img {
      transform: scale(1.25);
    }

    ._step:nth-child(3) ._image ::v-deep img {
      transform: translateY(-3%) scale(1.2);
    }

    ._number {
      top: 0;
      bottom: auto;
      left: -3.5rem;
      width: 2.5rem;
      height: 2.5rem;
      transform: translate(-0.25rem, -0.25rem);
      font-size: 1rem;
    }

    ._step-title {
      --heading-title-font-size: 1rem;
      --heading-title-font-line-height: 1.5rem;

      margin-top: 1rem;
    }

    ._step-text {
      margin-top: 0.25rem;
      font-size: 0.875rem;
      line-height: 1.375rem;
    }
  }
}
</style>
