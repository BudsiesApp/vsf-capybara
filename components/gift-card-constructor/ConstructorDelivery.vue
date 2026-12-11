<template>
  <div class="constructor-delivery">
    <SfHeading
      id="constructor-delivery-label"
      class="_question -required sf-heading--left sf-heading--no-underline"
      :level="3"
      :title="$t('When Should It Arrive?')"
    />

    <div
      class="_options _widget"
      role="group"
      aria-labelledby="constructor-delivery-label"
    >
      <SfRadio
        :selected="delivery"
        value="now"
        name="delivery"
        class="_option"
        @input="delivery = $event"
      >
        <template #label>
          <div class="_option-copy">
            <strong class="_name">
              {{ $t('Right after checkout') }}
            </strong>

            <span class="_date">
              {{ $t('Arrives in minutes') }}
            </span>

            <span class="_description">
              {{ $t('We’ll email it right away as a printable PDF.') }}
            </span>
          </div>
        </template>
      </SfRadio>

      <SfRadio
        v-if="timezoneOptions.length && christmasAvailable"
        :selected="delivery"
        value="christmas"
        name="delivery"
        class="_option"
        @input="delivery = $event"
      >
        <template #label>
          <div class="_option-copy">
            <strong class="_name">{{ $t('Christmas Morning') }}</strong>
            <span class="_date">{{ deliveryLabel }}</span>
            <span class="_description">{{ $t('We’ll email it to them first thing, their time.') }}</span>
          </div>
        </template>
      </SfRadio>

      <SfRadio v-if="timezoneOptions.length" :selected="delivery" value="date" name="delivery" class="_option" @input="delivery = $event">
        <template #label>
          <strong>{{ $t('Pick a date') }}</strong>
        </template>
      </SfRadio>
    </div>
    <p v-if="christmasError" role="alert">
      {{ $t('Christmas delivery is no longer available. Please choose another delivery option.') }}
    </p>

    <validation-provider v-if="value.delivery === 'date'" v-slot="{ errors }" slim rules="required" :name="$t('Delivery date')">
      <label class="_timezone">
        {{ $t('Delivery date') }}
        <input v-model="deliveryDate" type="date" :min="today" required>
        <span v-if="errors.length" role="alert">{{ errors[0] }}</span>
        <span v-else-if="dateError" role="alert">{{ $t('Choose a valid date from today onward.') }}</span>
      </label>
    </validation-provider>

    <validation-provider
      v-if="value.delivery !== 'now'"
      v-slot="{ errors }"
      slim
      rules="required"
      :name="$t('Recipient time zone')"
    >
      <div class="_timezone">
        <label id="constructor-timezone-label">
          {{ $t('Recipient time zone') }}
        </label>

        <SfSelect
          v-model="timezone"
          name="constructor-timezone"
          :label="$t('Select their time zone')"
          label-id="constructor-timezone-label"
          class="sf-select--underlined"
          :required="true"
          :valid="!errors.length"
          :error-message="errors[0]"
          :should-lock-scroll-on-open="isMobile"
        >
          <SfSelectOption
            v-for="zone in timezoneOptions"
            :key="zone.value"
            :value="zone.value"
          >
            {{ zone.label }}
          </SfSelectOption>
        </SfSelect>
      </div>
    </validation-provider>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from 'vue';
import { ValidationProvider } from 'vee-validate';
import { SfHeading, SfRadio, SfSelect } from '@storefront-ui/vue';
import { useMobileObserver } from 'src/modules/shared';
import { ConstructorTimezoneOption, constructorToday } from 'src/modules/gift-card/helpers/constructor-timezones';
import type { CardPersonalization } from './ConstructorFields.vue';

export default defineComponent({
  name: 'ConstructorDelivery',
  components: { SfHeading, SfRadio, SfSelect, ValidationProvider },
  props: {
    value: {
      type: Object as PropType<CardPersonalization>,
      required: true
    },
    timezoneOptions: {
      type: Array as PropType<ConstructorTimezoneOption[]>,
      required: true
    },
    christmasAvailable: {
      type: Boolean,
      default: true
    },
    dateError: { type: Boolean, default: false },
    christmasError: { type: Boolean, default: false },
    deliveryLabel: {
      type: String,
      required: true
    }
  },
  setup (props, { emit }) {
    const { isMobile } = useMobileObserver();
    const delivery = computed({
      get: () => props.value.delivery,
      set: (value: string) => emit('input', { ...props.value, delivery: value })
    });
    const deliveryDate = computed({
      get: () => props.value.deliveryDate,
      set: (value: string) => emit('input', { ...props.value, deliveryDate: value })
    });
    const today = computed(() => constructorToday(props.value.timezone, new Date()));
    const timezone = computed({
      get: () => props.value.timezone,
      set: (value: string) => emit('input', { ...props.value, timezone: value })
    });
    return { delivery, deliveryDate, today, timezone, isMobile };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

.constructor-delivery {
  @include constructor-form;

  ._options {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--spacer-sm);
  }

  ._option {
    @include constructor-option;

    --radio-container-align-items: flex-start;
  }

  ._option-copy {
    display: flex;
    flex-direction: column;
    gap: var(--spacer-2xs);
    text-align: left;
  }

  ._name {
    font-size: var(--font-base);
    font-weight: var(--font-semibold);
  }

  ._date {
    font-weight: var(--font-medium);
  }

  ._description {
    color: var(--c-text-muted);
    font-size: var(--font-sm);
  }

  ._timezone {
    margin-top: var(--spacer-sm);

    label {
      display: block;
      font-weight: var(--font-semibold);
    }
  }

  @include for-mobile {
    ._options {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
