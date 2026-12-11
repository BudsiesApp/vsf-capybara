<template>
  <div class="constructor-mini-summary">
    <p class="_recap">
      <span>
        <strong>{{ $t('Your gift:') }}</strong>
        <span class="_title">{{ recap }}</span>
      </span>

      <button
        type="button"
        class="_edit"
        data-edit
        @click="$emit('edit')"
      >
        {{ $t('Edit') }}
      </button>
    </p>

    <div class="_value _desktop-only">
      <span>{{ $t('Gift card value') }}</span>
      <strong class="_value-amount">{{ amount }}</strong>
    </div>

    <p class="_balance">
      <span class="_desktop-only">{{ balance }}</span>
      <span class="_mobile-only">{{ balanceWithValue }}</span>
    </p>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'ConstructorMiniSummary',
  props: {
    recap: {
      type: String,
      required: true
    },
    amount: {
      type: String,
      required: true
    },
    balance: {
      type: String,
      required: true
    },
    balanceWithValue: {
      type: String,
      required: true
    }
  }
});
</script>

<style lang="scss" scoped>
@import './form';

.constructor-mini-summary {
  @include constructor-form;

  display: flex;
  flex-direction: column;
  gap: 1.125rem;
  padding-top: 1.125rem;
  border-top: $constructor-border-width solid $constructor-border;

  ._recap {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--spacer-sm);
    margin: 0;
    color: $constructor-text;
    font-size: 0.9375rem;
    font-weight: var(--font-light);

    strong {
      font-weight: var(--font-bold);
    }
  }

  ._edit {
    padding: 0;
    border: 0;
    background: none;
    color: var(--gift-card-green);
    font: inherit;
    font-weight: var(--font-bold);
    cursor: pointer;
  }

  ._value {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: $constructor-text;
    font-weight: var(--font-bold);
    line-height: 1.35;
  }

  ._value-amount {
    color: var(--gift-card-green);
    font-size: 1.75rem;
  }

  ._balance {
    margin: 0;
    color: $constructor-muted;
    font-size: 0.875rem;
    font-weight: var(--font-light);
    line-height: 1.35;
  }

  @include for-mobile {
    gap: var(--spacer-base);
    padding-top: 0;
    border-top: 0;
  }
}
</style>
