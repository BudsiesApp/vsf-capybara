<template>
  <section class="gift-cards-how-it-works">
    <SfHeading
      class="_title sf-heading--no-underline"
      :level="2"
      :title="$t('How it works')"
    />
    <ol class="_steps">
      <li class="_step">
        <span class="_icon -envelope" aria-hidden="true" />
        <SfHeading class="_step-title sf-heading--no-underline" :level="3" :title="$t('You send the surprise')" />
        <p class="_step-text desktop-only">
          {{ $t("Pick a gift card design, add your note, and we'll deliver it by email — right away or on Christmas morning.") }}
        </p>
        <p class="_step-text mobile-only">
          {{ $t('By email — right away or on Christmas morning.') }}
        </p>
      </li>
      <li class="_step">
        <span class="_icon -drawing" aria-hidden="true" />
        <SfHeading class="_step-title sf-heading--no-underline" :level="3" :title="$t('Your artist creates')" />
        <p class="_step-text desktop-only">
          {{ $t('They can either draw something new, or pick a favorite photo. Then use the gift card to turn it into a plushie.') }}
        </p>
        <p class="_step-text mobile-only">
          {{ $t('They can either draw something new, or pick a favorite photo. Then use the gift card to turn it into a plush.') }}
        </p>
      </li>
      <li class="_step">
        <span class="_icon -plush" aria-hidden="true" />
        <SfHeading class="_step-title sf-heading--no-underline" :level="3" :title="$t('Voilà! Plushie magic!')" />
        <p class="_step-text desktop-only">
          {{ $t('Budsies designers sew each plushie by hand and ship it right to the door — their very own idea, made huggable.') }}
        </p>
        <p class="_step-text mobile-only">
          {{ $t('Sewn by hand by Budsies designers and shipped to the door — made huggable.') }}
        </p>
      </li>
    </ol>
  </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfHeading } from '@storefront-ui/vue';

export default defineComponent({
  name: 'GiftCardsHowItWorks',
  components: {
    SfHeading
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$card-radius: 16px;

.gift-cards-how-it-works {
  padding: 4.5rem var(--spacer-base) 4.375rem;
  overflow: hidden;
  background: var(--gift-card-green) url('../../assets/giftcards/christmas/how-deco-desktop.avif') calc(50% + 0.7rem) 1.5rem / 85.9rem auto no-repeat;

  ._title {
    --heading-padding: 0;
    --heading-title-color: var(--c-white);
    --heading-title-font-size: 2.5rem;
    --heading-title-font-weight: var(--font-bold);

    margin: 0 0 1.5rem;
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
    padding: 1.75rem 1.5rem;
    border-radius: $card-radius;
    background: var(--c-white);
    text-align: center;
  }

  ._icon {
    display: block;
    width: 8.125rem;
    aspect-ratio: 1;
    margin: 0 auto;
    background: center / contain no-repeat;

    &.-envelope {
      background-image: url('../../assets/giftcards/christmas/icon-envelope.avif');
    }

    &.-drawing {
      background-image: url('../../assets/giftcards/christmas/icon-drawing.avif');
    }

    &.-plush {
      background-image: url('../../assets/giftcards/christmas/icon-plush.avif');
    }
  }

  ._step-title {
    --heading-padding: 0;
    --heading-title-color: #{$constructor-text};
    --heading-title-font-size: 1.25rem;
    --heading-title-font-weight: var(--font-bold);

    margin: 0.875rem 0 0;
  }

  ._step-text {
    margin: 0.75rem 0 0;
    color: $constructor-muted;
    font-size: 0.9375rem;
    line-height: 1.35;
  }

  @include for-mobile {
    padding: 2.5rem var(--spacer-base) 1.5rem;
    background-image: url('../../assets/giftcards/christmas/how-deco-mobile.avif');
    background-position: left top;
    background-size: 100% auto;

    ._title {
      --heading-title-font-size: 1.75rem;

      margin-bottom: 1rem;
    }

    ._steps {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.9375rem;
    }

    ._step {
      display: grid;
      grid-template-columns: 5rem minmax(0, 1fr);
      grid-template-rows: auto 1fr;
      column-gap: 1.25rem;
      align-items: center;
      padding: 0.625rem 1.25rem;
      text-align: left;
    }

    ._icon {
      grid-row: 1 / span 3;
      width: 5rem;
    }

    ._step-title {
      --heading-title-font-size: 1rem;
      --heading-text-align: left;

      align-self: end;
      margin: 0;
    }

    ._step-text {
      align-self: start;
      margin-top: 0.25rem;
      font-size: 0.875rem;
    }
  }
}
</style>
