<template>
  <div class="constructor-selection">
    <section class="_block">
      <SfHeading
        id="constructor-amount-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Already have a budget in mind?')"
      />

      <p class="_help">
        {{ $t('Choose your own gift card amount.') }}
      </p>

      <div ref="amountSelector" class="_amounts _widget" role="group" aria-labelledby="constructor-amount-label">
        <button v-for="preset in presets" :key="preset" type="button" :aria-pressed="amountChoice === String(preset) ? 'true' : 'false'" @click="amountChoice = String(preset)">
          {{ '$' + preset }}
        </button>
        <button type="button" :aria-pressed="amountChoice === 'other' ? 'true' : 'false'" @click="amountChoice = 'other'">
          {{ $t('Other amount') }}
        </button>
        <label v-if="amountChoice === 'other'" ref="amountAnchor" class="_custom-amount">
          <span class="_custom-amount-label">{{ $t('Amount in USD') }}</span>
          <span class="_custom-amount-input">
            $<input id="constructor-custom-amount" v-model="customAmount" type="number" step="1" :min="minimum" :max="maximum" :aria-label="$t('Amount in USD').toString()" :aria-invalid="!!shownAmountError" @blur="amountTouched = true">
          </span>
          <span class="_error-slot">
            <span v-if="shownAmountError" class="_error" role="alert">{{ shownAmountError }}</span>
          </span>
        </label>
      </div>
    </section>

    <section class="_block">
      <SfHeading
        id="constructor-plush-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('Not sure how much to give?')"
      />

      <p class="_help">
        {{ $t('Use our calculator to find out.') }}
        {{ $t('Your gift card can be used toward anything at budsies.com.') }}
      </p>

      <div
        class="_plushes _widget"
        :class="{ '-amount-selected': amountChoice }"
        role="group"
        aria-labelledby="constructor-plush-label"
      >
        <template v-for="option in plushOptions">
          <strong v-if="option.id === 'commission'" :key="`${option.id}-title`" class="_other-title">
            {{ $t('Looking for something more detailed?') }}
          </strong>

          <SfRadio
            :key="option.id"
            :class="{ '-commission': option.id === 'commission' }"
            :selected="amountChoice ? '' : plush"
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

                  <span v-if="option.price" class="_plush-price">
                    {{ option.price }}
                  </span>
                </div>
              </div>
            </template>
          </SfRadio>
        </template>
      </div>
    </section>

    <section v-if="plush && !amountChoice" class="_block _quantity">
      <div class="_quantity-copy">
        <SfHeading
          id="constructor-quantity-label"
          class="_question sf-heading--left sf-heading--no-underline"
          :level="3"
          :title="$t('How many plushies?')"
        />

        <p class="_help desktop-only">
          {{ $t('All plushies go on one gift card. Gifting kids separately? Add a new gift card for each.') }}
        </p>
      </div>

      <ACustomProductQuantity
        v-model="quantity"
        :max="5"
        aria-labelledby="constructor-quantity-label"
      />

      <p class="_help _quantity-help mobile-only">
        {{ $t('All plushies go on one gift card. Gifting kids separately? Add a new gift card for each.') }}
      </p>
    </section>

    <section v-if="plush && !amountChoice" class="_block _ship">
      <label id="constructor-country-label" class="_field-label">
        {{ $t('Recipient’s shipping country') }} *
      </label>

      <MMultiselect
        v-model="country"
        class="_destination _country"
        name="constructor-country"
        id-field="code"
        label-field="name"
        labelled-by="constructor-country-label"
        autocomplete=""
        :options="countryOptions"
      />

      <template v-if="showState">
        <label id="constructor-state-label" class="_field-label _state-label">
          {{ $t('Recipient’s state (optional)') }}
        </label>

        <MMultiselect
          v-model="usState"
          class="_destination _state"
          name="constructor-state"
          id-field="value"
          label-field="name"
          labelled-by="constructor-state-label"
          autocomplete=""
          :options="stateOptions"
          :required="false"
          :prevent-deselect="true"
          :preserve-order="true"
          :search-fields="['name', 'code']"
        />
      </template>

      <div class="_shipping">
        <span class="_shipping-label">
          {{ shippingLabel }}<span class="mobile-only">: {{ shippingAmount || '—' }}</span>
        </span>

        <span class="_shipping-price desktop-only">
          {{ shippingAmount || '—' }}
        </span>
      </div>
    </section>

    <constructor-upgrades
      v-if="plush && !amountChoice && plush !== 'commission'"
      v-model="upgradesEnabled"
      class="_block"
      :quantity="quantity"
      :upgrades="upgrades"
      :amount="upgradesAmount"
    />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { SfHeading, SfRadio } from '@storefront-ui/vue';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import ConstructorUpgrades from './ConstructorUpgrades.vue';
import MMultiselect from 'theme/components/molecules/m-multiselect.vue';
import { ConstructorProduct } from 'src/modules/gift-card/helpers/constructor-shipping';

export interface GiftSelection {
  plush: ConstructorProduct | '';
  quantity: number;
  country: string;
  usState: string;
  upgradesEnabled: boolean;
  amountChoice: string;
  customAmount: string;
}

export interface PlushOption {
  id: ConstructorProduct;
  name: string;
  caption: string;
  image?: string;
  price?: string;
}

export interface UpgradeOption {
  sku: string;
  name: string;
  image?: string;
  description: string;
  price: string;
}

export default defineComponent({
  name: 'ConstructorSelection',
  components: {
    SfHeading,
    ConstructorUpgrades,
    SfRadio,
    MMultiselect,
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
    stateOptions: {
      type: Array as PropType<{ value: string; name: string; code?: string }[]>,
      required: true
    },
    showState: {
      type: Boolean,
      default: false
    },
    upgrades: {
      type: Array as PropType<UpgradeOption[]>,
      required: true
    },
    upgradesAmount: {
      type: String,
      required: true
    },
    shippingLabel: {
      type: String,
      required: true
    },
    shippingAmount: {
      type: String,
      required: true
    },
    presets: { type: Array as PropType<number[]>, required: true },
    minimum: { type: Number, default: 0 },
    maximum: { type: Number, default: 0 },
    amountError: { type: String, default: '' }
  },
  setup (props, { emit }) {
    const amountAnchor = ref<HTMLElement | null>(null);
    const amountSelector = ref<HTMLElement | null>(null);
    const amountTouched = ref(false);
    watch(() => props.value.amountChoice, () => { amountTouched.value = false; });
    function field<K extends keyof GiftSelection> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: GiftSelection[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    return {
      amountAnchor,
      amountSelector,
      amountTouched,
      shownAmountError: computed(() => amountTouched.value ? props.amountError : ''),
      scrollToAmount: () => {
        amountTouched.value = true;
        amountAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
      scrollToAmountSelector: () => amountSelector.value?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      plush: computed({
        get: () => props.value.plush,
        set: (value: ConstructorProduct) => emit('input', { ...props.value, plush: value, amountChoice: '' })
      }),
      amountChoice: computed({
        get: () => props.value.amountChoice,
        set: (value: string) => emit('input', { ...props.value, amountChoice: value, plush: '' })
      }),
      customAmount: field('customAmount'),
      quantity: field('quantity'),
      country: field('country'),
      usState: field('usState'),
      upgradesEnabled: field('upgradesEnabled')
    };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

$plush-thumbnail-size: 6.25rem;
$plush-thumbnail-mobile-size: 4.75rem;
$stepper-sign-size: 0.75rem;
$stepper-sign-weight: 2px;

.constructor-selection {
  @include constructor-form;

  ._plushes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;

    &.-amount-selected ._plush-option {
      --radio-checkmark-transition: none;
      transition: none;
    }
  }

  ._plush-option {
    @include constructor-option;

    --radio-container-padding: 0.875rem;
    --radio-content-margin: 0;
    --radio-background: #{$constructor-selected-background};
    --radio-container-align-items: flex-start;

    ::v-deep .sf-radio__checkmark {
      display: none;
    }
  }

  ._plush {
    display: flex;
    gap: 0.875rem;
    align-items: flex-start;
    text-align: left;
  }

  ._plush-image {
    flex: none;
    width: $plush-thumbnail-size;
    height: $plush-thumbnail-size;
    object-fit: contain;
    background: $constructor-image-background;
    border-radius: $constructor-image-radius;
  }

  ._plush-copy {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
    line-height: 1.35;
  }

  ._plush-name {
    font-size: 1.1875rem;
    font-weight: var(--font-bold);
    color: $constructor-text;
  }

  ._plush-caption {
    font-size: 0.875rem;
    font-weight: var(--font-light);
    color: $constructor-muted;
  }

  ._plush-price {
    font-size: 0.9375rem;
    font-weight: var(--font-bold);
    color: var(--gift-card-green);
  }

  ._other-title {
    grid-column: 1 / -1;
    padding-top: 0.875rem;
    border-top: 1px solid $constructor-divider-light;
    font-size: 1rem;
    font-weight: var(--font-bold);
    color: $constructor-text;
  }

  ._plush-option.-commission {
    grid-column: 1 / -1;
  }

  ._amounts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;

    button {
      padding: 0.5rem 1rem;
      border: 1px solid $constructor-border;
      border-radius: $constructor-image-radius;
      background: var(--c-white);
      color: $constructor-text;
      font-family: inherit;
      font-size: 0.875rem;
      font-weight: var(--font-bold);
      line-height: 1.35;
      cursor: pointer;
    }

    button[aria-pressed='true'] {
      border-color: var(--gift-card-green);
      box-shadow: inset 0 0 0 2px var(--gift-card-green);
      background: $constructor-selected-background;
    }
  }

  // Its own row under the chips, so its label and underline don't sit out of line beside them.
  ._custom-amount {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    flex-basis: 100%;
    margin-top: 0.25rem;
  }

  ._custom-amount-label {
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    color: $constructor-text;
  }

  ._custom-amount-input {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    width: 12rem;
    max-width: 100%;
    border-bottom: 1px solid var(--gift-card-underline);
    font-size: 1rem;

    input {
      width: 100%;
      padding: 0.375rem 0;
      border: 0;
      font: inherit;
      font-weight: var(--font-light);
      background: transparent;
    }
  }

  // Room for the error is kept while there is none, so showing it moves nothing below.
  ._error-slot {
    min-height: 1.35em;
    font-size: 0.875rem;
    line-height: 1.35;
  }

  ._error {
    color: var(--c-danger);
  }

  ._quantity {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: var(--spacer-sm) var(--spacer-base);
  }

  // The copy takes the row's remaining width, so the stepper stays beside the heading.
  ._quantity-copy {
    flex: 1 1 0;
    min-width: 0;
  }

  ._quantity-help {
    flex-basis: 100%;
    margin: 0;
  }

  ._quantity ::v-deep .a-custom-product-quantity {
    gap: 0.875rem;

    // The font's "-" and "+" sit above the middle of the square, so the signs are drawn as bars
    // centred in it, with borders so they keep the text colour in forced-colors mode. The buttons'
    // accessible names are their aria-labels.
    ._handle {
      position: relative;
      width: 2rem;
      height: 2rem;
      border: 1px solid $constructor-text;
      border-radius: 0;
      color: $constructor-text;
      font-size: 0;

      &::before,
      &::after {
        position: absolute;
        top: 50%;
        left: 50%;
        width: $stepper-sign-size;
        height: 0;
        border-top: $stepper-sign-weight solid currentColor;
        content: '';
        transform: translate(-50%, -50%);
      }

      &::after {
        width: 0;
        height: $stepper-sign-size;
        border-top: 0;
        border-left: $stepper-sign-weight solid currentColor;
      }

      &.-down::after {
        content: none;
      }
    }

    ._value {
      min-width: 0.75rem;
      border: 0;
      font-size: 1.125rem;
      font-weight: var(--font-bold);
    }
  }

  ._ship {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  ._destination {
    --multiselect-margin: 0;
    --multiselect-tags-min-height: 0;
    --multiselect-tags-padding-top: 0;
    --input-margin: 0;
    --input-border-color: var(--gift-card-underline);

    align-self: stretch;

    ::v-deep .multiselect__tags {
      padding: 0.375rem 2rem 0.375rem 0;
      border-bottom-color: var(--gift-card-underline);
    }

    ::v-deep .multiselect__input,
    ::v-deep .multiselect__single {
      min-height: 0;
      line-height: 1.5;
      font-weight: var(--font-light);
    }

    ::v-deep .multiselect__single {
      display: block;
    }

    ::v-deep .m-multiselect__error-message {
      display: none;
    }
  }

  ._state-label {
    margin-top: var(--spacer-sm);
  }

  ._shipping {
    display: flex;
    justify-content: space-between;
    gap: var(--spacer-sm);
    margin-top: var(--spacer-xs);
    font-size: 0.875rem;
    color: $constructor-muted;
  }

  ._shipping-label {
    font-weight: var(--font-light);
  }

  ._shipping-price {
    color: var(--gift-card-green);
    font-size: 0.9375rem;
    font-weight: var(--font-bold);
  }

  @include for-mobile {
    ._plushes {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.625rem;
    }

    ._plush-option {
      --radio-container-padding: 0.75rem;
    }

    ._quantity {
      row-gap: 0.75rem;
    }

    ._plush {
      align-items: center;
      gap: 0.75rem;
    }

    ._plush-image {
      width: $plush-thumbnail-mobile-size;
      height: $plush-thumbnail-mobile-size;
    }

    ._plush-name {
      font-size: 1.0625rem;
    }

    ._amounts button {
      padding: 0.5rem 0.75rem;
      font-size: 0.8125rem;
    }

    // The amount error takes two lines here.
    ._error-slot {
      min-height: 2.7em;
    }
    ._shipping {
      font-size: 0.8125rem;
    }
  }
}
</style>
