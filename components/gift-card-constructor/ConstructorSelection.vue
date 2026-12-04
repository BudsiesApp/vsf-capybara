<template>
  <div class="constructor-selection">
    <section class="_block">
      <SfHeading
        id="constructor-plush-label"
        class="_question -required sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Choose Their Plush')"
      />

      <p class="_help">
        {{ $t('No drawing or photo needed now. They’ll pick their own after Christmas.') }}
      </p>

      <div
        class="_plushes _widget"
        role="group"
        aria-labelledby="constructor-plush-label"
      >
        <SfRadio
          v-for="option in plushOptions"
          :key="option.id"
          :selected="plush"
          :value="option.id"
          name="plush"
          class="_plush-option"
          @input="plush = $event"
        >
          <template #label>
            <div class="_plush">
              <img
                v-if="option.image"
                class="_plush-image"
                :src="option.image"
                :alt="option.name"
              >

              <div class="_plush-copy">
                <strong class="_plush-name">
                  {{ option.name }}
                </strong>

                <span class="_plush-caption">
                  {{ option.caption }}
                </span>

                <span class="_plush-description">
                  {{ option.description }}
                </span>

                <constructor-price
                  v-if="option.price"
                  :regular="option.regular"
                  :price="option.price"
                />
              </div>
            </div>
          </template>
        </SfRadio>
      </div>
    </section>

    <section class="_block _quantity">
      <div>
        <SfHeading
          id="constructor-quantity-label"
          class="_question sf-heading--left sf-heading--no-underline"
          :level="3"
          :title="$t('How Many?')"
        />

        <p class="_help">
          {{ $t('Getting one for each sibling? The card can cover up to 5, shipped together.') }}
        </p>
      </div>

      <ACustomProductQuantity
        v-model="quantity"
        :max="5"
        aria-labelledby="constructor-quantity-label"
      />
    </section>

    <section class="_block">
      <SfHeading
        id="constructor-country-label"
        class="_question -required sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Ship To')"
      />

      <p class="_help">
        {{ $t('Where should we send their plush? Shipping is included in the card.') }}
      </p>

      <SfSelect
        v-model="country"
        name="constructor-country"
        :label="$t('Shipping country')"
        label-id="constructor-country-label"
        class="_country _widget sf-select--underlined"
        :should-lock-scroll-on-open="isMobile"
      >
        <SfSelectOption
          v-for="option in countryOptions"
          :key="option.code"
          :value="option.code"
        >
          {{ option.name }}
        </SfSelectOption>
      </SfSelect>

      <div class="_shipping">
        <span class="_shipping-label">
          {{ shippingLabel }}
        </span>

        <constructor-price :price="shippingAmount" />
      </div>
    </section>

    <constructor-upgrades
      v-model="upgradesEnabled"
      class="_block"
      :quantity="quantity"
      :upgrades="upgrades"
      :amount="upgradesAmount"
      :regular-amount="upgradesRegularAmount"
    />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue';
import { SfHeading, SfRadio, SfSelect } from '@storefront-ui/vue';
import { useMobileObserver } from 'src/modules/shared';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import ConstructorPrice from './ConstructorPrice.vue';
import ConstructorUpgrades from './ConstructorUpgrades.vue';
import { ConstructorPlush } from 'src/modules/gift-card/helpers/constructor-shipping';

export interface GiftSelection {
  plush: ConstructorPlush;
  quantity: number;
  country: string;
  upgradesEnabled: boolean;
}

export interface PlushOption {
  id: ConstructorPlush;
  name: string;
  caption: string;
  description: string;
  image?: string;
  regular?: string;
  price?: string;
}

export interface UpgradeOption {
  sku: string;
  name: string;
  image?: string;
  description: string;
  price: string;
  regular?: string;
}

export default defineComponent({
  name: 'ConstructorSelection',
  components: {
    SfHeading,
    ConstructorUpgrades,
    SfRadio,
    SfSelect,
    ConstructorPrice,
    ACustomProductQuantity
  },
  props: {
    value: {
      type: Object as PropType<GiftSelection>,
      required: true
    },
    plushOptions: {
      type: Array as PropType<PlushOption[]>,
      required: true
    },
    countryOptions: {
      type: Array as PropType<{ code: string; name: string }[]>,
      required: true
    },
    upgrades: {
      type: Array as PropType<UpgradeOption[]>,
      required: true
    },
    upgradesAmount: {
      type: String,
      required: true
    },
    upgradesRegularAmount: {
      type: String,
      default: ''
    },
    shippingLabel: {
      type: String,
      required: true
    },
    shippingAmount: {
      type: String,
      required: true
    }
  },
  setup (props, { emit }) {
    const { isMobile } = useMobileObserver();
    function field<K extends keyof GiftSelection> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: GiftSelection[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    return {
      isMobile,
      plush: field('plush'),
      quantity: field('quantity'),
      country: field('country'),
      upgradesEnabled: field('upgradesEnabled')
    };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

$plush-thumbnail-size: 6rem;
$question-row-max-width: 32.5rem;
$country-field-max-width: 26rem;

.constructor-selection {
  @include constructor-form;

  ._plushes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--spacer-sm);
  }

  ._plush-option {
    @include constructor-option;

    --radio-container-align-items: flex-start;
  }

  ._plush {
    display: grid;
    grid-template-columns: $plush-thumbnail-size minmax(0, 1fr);
    gap: var(--spacer-sm);
    text-align: left;
  }

  ._plush-image {
    width: $plush-thumbnail-size;
    height: $plush-thumbnail-size;
    object-fit: cover;
    border-radius: $constructor-card-radius;
  }

  ._plush-copy {
    display: flex;
    flex-direction: column;
    gap: var(--spacer-2xs);
    min-width: 0;

    ._price {
      flex-wrap: wrap;
      white-space: normal;
    }
  }

  ._plush-name {
    font-size: var(--font-base);
    font-weight: var(--font-semibold);
  }

  ._plush-caption,
  ._plush-description {
    font-size: var(--font-sm);
  }

  ._plush-caption {
    color: var(--c-text-muted);
  }

  ._quantity {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacer-base);
    max-width: $question-row-max-width;
  }

  ._country {
    --select-width: 100%;

    max-width: $country-field-max-width;
  }

  ._shipping {
    display: flex;
    align-items: center;
    gap: var(--spacer-sm);
    max-width: $question-row-max-width;
    font-size: var(--font-sm);
  }

  ._shipping-label {
    flex: 1;
  }

  @include for-mobile {
    ._plushes {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
