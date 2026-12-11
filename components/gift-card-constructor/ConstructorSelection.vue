<template>
  <div class="constructor-selection">
    <section class="_block">
      <SfHeading
        id="constructor-plush-label"
        class="_question sf-heading--left sf-heading--no-underline"
        :level="3"
        :title="$t('What would you like to give?')"
      />

      <p class="_help">
        <span class="desktop-only">
          {{ $t('No drawing needed yet — that’s the fun part for later. We’ll work out the gift card value, and it works on anything at budsies.com.') }}
        </span>
        <span class="mobile-only">
          {{ $t('No drawing needed yet — that’s the fun part for later. We’ll work out the value, and it works on anything at budsies.com.') }}
        </span>
      </p>

      <div
        class="_plushes _widget"
        :class="{ '-amount-selected': amountChoice }"
        role="group"
        aria-labelledby="constructor-plush-label"
      >
        <SfRadio
          v-for="option in plushCards"
          :key="option.id"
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
      </div>

      <div class="_other">
        <strong class="_other-title">
          {{ $t('Other ways to give') }}
        </strong>

        <p class="_help">
          {{ $t('Gifting an artist with their own character?') }}
          <button
            type="button"
            class="_commission"
            data-commission
            :aria-pressed="!amountChoice && plush === 'commission' ? 'true' : 'false'"
            @click="plush = 'commission'"
          >
            {{ commissionLabel }}
          </button>
        </p>

        <p class="_help">
          {{ $t('Not sure what your little one will dream up? Choose an amount:') }}
        </p>

        <div class="_amounts">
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
      </div>
    </section>

    <section v-if="!amountChoice" class="_block _quantity">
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

    <section v-if="!amountChoice" class="_block _ship">
      <label id="constructor-country-label" class="_field-label">
        {{ $t('Recipient’s shipping country') }} *
      </label>

      <SfSelect
        v-model="country"
        name="constructor-country"
        label-id="constructor-country-label"
        class="_country sf-select--underlined"
        :should-lock-scroll-on-open="isMobile"
        @click.native.capture="revealOpenSelectList"
        @keydown.native.enter.capture="revealOpenSelectList"
        @keydown.native.space.capture="revealOpenSelectList"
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
          {{ shippingLabel }}<span class="mobile-only">: {{ shippingAmount || '—' }}</span>
        </span>

        <span class="_shipping-price desktop-only">
          {{ shippingAmount || '—' }}
        </span>
      </div>
    </section>

    <constructor-upgrades
      v-if="!amountChoice && plush !== 'commission'"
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
import { SfHeading, SfRadio, SfSelect } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { useMobileObserver } from 'src/modules/shared';
import ACustomProductQuantity from 'theme/components/atoms/a-custom-product-quantity.vue';
import ConstructorUpgrades from './ConstructorUpgrades.vue';
import { revealOpenSelectList } from './reveal-select-list';
import { ConstructorProduct } from 'src/modules/gift-card/helpers/constructor-shipping';

export interface GiftSelection {
  plush: ConstructorProduct;
  quantity: number;
  country: string;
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
  wholePrice?: string;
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
    SfSelect,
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
    const amountTouched = ref(false);
    watch(() => props.value.amountChoice, () => { amountTouched.value = false; });
    const { isMobile } = useMobileObserver();
    const i18n = useI18n();
    const commission = computed(() => props.plushOptions.find(option => option.id === 'commission'));
    function field<K extends keyof GiftSelection> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: GiftSelection[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    return {
      isMobile,
      revealOpenSelectList,
      plushCards: computed(() => props.plushOptions.filter(option => option.id !== 'commission')),
      commissionLabel: computed(() => commission.value?.wholePrice
        ? i18n.t('Cover a Specialty Commission ({price}) →', { price: commission.value.wholePrice }).toString()
        : i18n.t('Cover a Specialty Commission →').toString()),
      amountAnchor,
      amountTouched,
      shownAmountError: computed(() => amountTouched.value ? props.amountError : ''),
      scrollToAmount: () => {
        amountTouched.value = true;
        amountAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
      plush: computed({
        get: () => props.value.plush,
        set: (value: ConstructorProduct) => emit('input', { ...props.value, plush: value, amountChoice: '' })
      }),
      amountChoice: field('amountChoice'),
      customAmount: field('customAmount'),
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

  ._other {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    margin-top: var(--spacer-sm);
    padding-top: 0.875rem;
    border-top: 1px solid $constructor-divider-light;

    ._help {
      margin: 0;
    }
  }

  ._other-title {
    font-size: 0.875rem;
    font-weight: var(--font-bold);
    color: $constructor-muted;
  }

  // Its box is the same in both states, so selecting it moves nothing. The vertical margin keeps
  // the selected border and the focus ring clear of the line above; the horizontal one keeps its
  // text in line with the column.
  ._commission {
    display: inline-block;
    padding: 0.125rem 0.375rem;
    margin: 0.25rem calc(-0.375rem - 2px);
    border: 2px solid transparent;
    border-radius: $constructor-image-radius;
    background: none;
    color: var(--gift-card-green);
    font: inherit;
    font-weight: var(--font-bold);
    text-align: left;
    cursor: pointer;

    &:focus {
      outline: none;
    }

    &:focus-visible {
      outline: 2px solid var(--gift-card-green);
      outline-offset: 2px;
    }

    &[aria-pressed='true'] {
      border-color: var(--gift-card-green);
      background: $constructor-selected-background;
    }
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

  ._country {
    @include constructor-underline;

    --select-width: 100%;

    // The country always has a value, so it never shows an error.
    ::v-deep .sf-select__error-message {
      display: none;
    }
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
