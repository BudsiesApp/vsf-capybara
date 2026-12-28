<template>
  <section class="gift-cards-faq">
    <SfHeading
      class="_title sf-heading--left sf-heading--no-underline"
      :level="2"
      :title="$t('Gift card questions')"
    />
    <MExpandableSection
      v-for="item in questions"
      :key="item.question"
      class="_question"
      title-tag="h3"
      :title="$t(item.question).toString()"
    >
      <p>{{ $t(item.answer) }}</p>
    </MExpandableSection>
    <MExpandableSection
      v-if="productionWeeks"
      class="_question"
      title-tag="h3"
      :title="$t('How long does it take to make a Budsie or Selfie after the artwork is submitted?').toString()"
    >
      <p>
        {{ productionWeeks.budsie === productionWeeks.selfie
          ? $t('Once we receive the drawing or photo, it takes about {weeks} weeks to make a Budsie or Selfie. Shipping time is extra.', { weeks: productionWeeks.budsie })
          : $t('Once we receive the drawing or photo, it takes about {budsie} weeks to make a Budsie and {selfie} weeks to make a Selfie. Shipping time is extra.', productionWeeks) }}
      </p>
    </MExpandableSection>
    <MExpandableSection
      class="_question"
      title-tag="h3"
      :title="$t('Have additional questions?').toString()"
    >
      <p>
        <a href="https://support.budsies.com/support/home" target="_blank" rel="noopener">{{ $t('Contact Us') }}</a>
      </p>
    </MExpandableSection>
  </section>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { SfHeading } from '@storefront-ui/vue';
import MExpandableSection from 'theme/components/molecules/m-expandable-section.vue';

const questions = [
  {
    question: 'How do gift cards get delivered?',
    answer: 'By email, right after checkout, on Christmas morning, or on a date you pick.'
  },
  {
    question: 'Can the gift card be used on any product?',
    answer: 'Yes — Budsies, Selfies, Specialty Commissions, pillows and more. If the chosen creation costs more, the difference is simply paid at checkout.'
  },
  {
    question: 'What if prices change before it’s used?',
    answer: 'The card holds a dollar balance. If the chosen creation costs more, the difference is paid at checkout.'
  },
  {
    question: 'What happens to any leftover balance?',
    answer: 'It stays on the card for their next order.'
  },
  {
    question: 'Is there a fee? What’s the fine print?',
    answer: 'There is never a fee for purchasing gift cards. Gift cards remain valid for 5 years after the purchase date.'
  }
];

export default defineComponent({
  name: 'GiftCardsFaq',
  components: {
    SfHeading,
    MExpandableSection
  },
  props: {
    productionWeeks: {
      type: Object as PropType<{ budsie: number; selfie: number }>,
      default: null
    }
  },
  setup () {
    return { questions };
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.gift-cards-faq {
  max-width: $constructor-max-width;
  margin: 0 auto;
  padding: 2.5rem var(--spacer-base) 4rem;
  color: $constructor-text;

  ._title {
    --heading-padding: 0;
    --heading-title-color: #{$constructor-text};
    --heading-title-font-size: 2.75rem;
    --heading-title-font-weight: var(--font-bold);
  }

  ._question {
    --expandable-section-border: 1px solid #{$constructor-border};
    --expandable-section-padding: 1.25rem;
    --expandable-section-title-font-size: 1.0625rem;
    --expandable-section-body-margin-top: 0.75rem;
    --chevron-size: 1rem;

    margin-top: 0.75rem;
    border: 1px solid $constructor-border;
    border-radius: 8px;
    line-height: 1.34;

    p {
      margin: 0;
      color: $constructor-muted;
      font-size: 0.9375rem;
      line-height: 1.4;
    }

    a {
      color: var(--gift-card-green);
      font-weight: var(--font-bold);
      text-decoration: none;
    }
  }

  @include for-mobile {
    padding-top: 1.5rem;

    ._title {
      --heading-title-font-size: 2rem;
    }

    ._question {
      --expandable-section-padding: 0.875rem 0.9375rem;
      --expandable-section-title-font-size: 0.9375rem;
    }
  }
}
</style>
