<template>
  <aside class="constructor-mini-summary">
    <SfHeading
      class="_question sf-heading--left sf-heading--no-underline"
      :level="2"
      :title="$t('Your Gift')"
    />

    <div class="_recap _widget">
      <img
        v-if="image"
        class="_thumb"
        :src="image"
        :alt="title"
      >

      <strong class="_title">
        {{ title }}
      </strong>

      <SfButton
        type="button"
        class="_edit sf-button--text color-secondary"
        data-edit
        @click="$emit('edit')"
      >
        {{ $t('Edit') }}
      </SfButton>

      <dl v-if="country" class="_list">
        <dt v-if="upgrades">
          {{ $t('Upgrades') }}
        </dt>

        <dd v-if="upgrades">
          {{ upgrades }}
        </dd>

        <dt>
          {{ $t('Ships to') }}
        </dt>

        <dd>
          {{ country }}
        </dd>
      </dl>

      <div class="_value">
        <small>
          {{ $t('Gift card value') }}
        </small>

        <constructor-price
          :price="amount"
          large
        />
      </div>
    </div>
  </aside>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { SfButton, SfHeading } from '@storefront-ui/vue';
import ConstructorPrice from './ConstructorPrice.vue';

export default defineComponent({
  name: 'ConstructorMiniSummary',
  components: { SfButton, SfHeading, ConstructorPrice },
  props: {
    title: {
      type: String,
      required: true
    },
    image: {
      type: String,
      default: ''
    },
    upgrades: {
      type: String,
      required: true
    },
    country: {
      type: String,
      required: true
    },
    amount: {
      type: String,
      required: true
    }
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

$recap-thumbnail-size: 4.75rem;

.constructor-mini-summary {
  @include constructor-form;

  ._recap {
    @include constructor-card;

    display: grid;
    grid-template-columns: $recap-thumbnail-size minmax(0, 1fr) auto;
    grid-template-areas:
      'thumb title edit'
      'thumb list value';
    gap: var(--spacer-2xs) var(--spacer-sm);
    align-items: start;
    padding: var(--spacer-sm) var(--spacer-base);
  }

  ._thumb {
    grid-area: thumb;
    width: $recap-thumbnail-size;
    height: $recap-thumbnail-size;
    object-fit: cover;
    border-radius: $constructor-card-radius;
    align-self: center;
  }

  ._title {
    grid-area: title;
    align-self: center;
    font-weight: var(--font-semibold);
  }

  ._edit {
    grid-area: edit;
    justify-self: end;
  }

  ._list {
    grid-area: list;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--spacer-2xs) var(--spacer-xs);
    margin: 0;
    font-size: var(--font-sm);

    dt {
      color: var(--c-text-muted);
    }

    dd {
      margin: 0;
    }
  }

  ._value {
    grid-area: value;
    justify-self: end;
    align-self: end;
    text-align: right;

    small {
      display: block;
      color: var(--c-text-muted);
      font-size: var(--font-xs);
    }
  }

  @include for-mobile {
    ._recap {
      grid-template-areas:
        'thumb title edit'
        'thumb list list'
        'value value value';
    }

    ._value {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      justify-self: stretch;
      padding-top: var(--spacer-xs);
      border-top: $constructor-border-width solid var(--c-divider);
    }
  }
}
</style>
