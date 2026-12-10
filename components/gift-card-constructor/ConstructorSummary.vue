<template>
  <aside class="constructor-summary">
    <SfHeading
      class="_question sf-heading--left sf-heading--no-underline"
      :level="2"
      :title="$t('Your Gift')"
    />

    <p class="_help">
      {{ $t('Updates as you choose.') }}
    </p>

    <div class="_card _widget">
      <div class="_gift">
        <img
          v-if="image"
          class="_gift-image"
          :src="image"
          :alt="title"
        >

        <div class="_gift-tag">
          <small>
            {{ title }}
          </small>

          <constructor-price
            :price="amount"
            large
          />
        </div>
      </div>

      <SfHeading
        v-if="ratesStatus !== 'amount'"
        class="_card-title sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('What the Card Covers')"
      />

      <div
        v-for="row in rows"
        :key="row.key"
        class="_row"
        :class="{ '-total': row.key === 'total' }"
      >
        <span class="_row-label">
          {{ row.label }}

          <small v-if="row.detail">
            {{ row.detail }}
          </small>
        </span>

        <constructor-price
          :price="row.amount"
          :regular="row.regular"
          :large="row.key === 'total'"
        />
      </div>

      <p v-if="ratesStatus === 'failed'" role="alert">
        {{ $t("Shipping rates couldn't be loaded. Please try again.") }}
      </p>
      <p v-if="ratesStatus === 'unavailable'" role="alert">
        {{ $t("Sorry, we currently don't ship to {country}.", { country }) }}
      </p>

      <i18n
        v-if="ratesStatus === 'ready'"
        :path="note"
        tag="div"
        class="_note"
      >
        <template #value>
          <div class="_note-value">
            <constructor-price :price="amount" />
          </div>
        </template>

        <template #quantity>
          <span v-text="quantity" />
        </template>

        <template #plush>
          <span v-text="plush" />
        </template>
      </i18n>

      <SfButton
        v-if="step === 1"
        type="button"
        class="_next color-primary sf-button--full-width"
        data-next
        :aria-disabled="!ready"
        @click="$emit('next')"
      >
        {{ $t('Next: Personalize') }}
      </SfButton>
    </div>
  </aside>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { SfButton, SfHeading } from '@storefront-ui/vue';
import ConstructorPrice from './ConstructorPrice.vue';

export interface SummaryRow {
  key: string;
  label: string;
  amount: string;
  detail?: string;
  regular?: string;
}

export default defineComponent({
  name: 'ConstructorSummary',
  components: { SfButton, SfHeading, ConstructorPrice },
  props: {
    ratesStatus: { type: String, required: true },
    country: { type: String, required: true },
    rows: {
      type: Array as PropType<SummaryRow[]>,
      required: true
    },
    note: {
      type: String,
      required: true
    },
    plush: {
      type: String,
      required: true
    },
    quantity: {
      type: Number,
      required: true
    },
    title: {
      type: String,
      required: true
    },
    image: {
      type: String,
      default: ''
    },
    step: {
      type: Number,
      required: true
    },
    ready: {
      type: Boolean,
      required: true
    },
    amount: {
      type: String,
      default: ''
    }
  }
});
</script>

<style lang="scss" scoped>
@import './form';

$gift-image-ratio: 16 / 10;

.constructor-summary {
  @include constructor-form;

  ._card {
    @include constructor-card;

    padding: var(--spacer-base);
    background: var(--c-light);
  }

  ._gift {
    margin-bottom: var(--spacer-base);
  }

  ._gift-image {
    display: block;
    width: 100%;
    aspect-ratio: $gift-image-ratio;
    object-fit: cover;
    border-radius: $constructor-card-radius;
  }

  ._gift-tag {
    margin-top: var(--spacer-xs);

    small {
      display: block;
      color: var(--c-text-muted);
      font-size: var(--font-sm);
    }
  }

  ._card-title {
    --heading-title-font-size: var(--font-base);
    --heading-title-font-weight: var(--font-semibold);
    --heading-title-margin: 0 0 var(--spacer-xs);
  }

  ._row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--spacer-sm);
    padding: var(--spacer-2xs) 0;

    &.-total {
      align-items: center;
      margin-top: var(--spacer-xs);
      padding-top: var(--spacer-sm);
      border-top: $constructor-border-width solid var(--c-divider);
      font-weight: var(--font-bold);
    }
  }

  ._row-label small {
    display: block;
    color: var(--c-text-muted);
    font-size: var(--font-sm);
  }

  ._note {
    margin-top: var(--spacer-sm);
    font-size: var(--font-sm);
  }

  ._note-value {
    display: inline-block;
    font-weight: var(--font-bold);
  }

  ._next {
    margin-top: var(--spacer-base);
  }
}
</style>
