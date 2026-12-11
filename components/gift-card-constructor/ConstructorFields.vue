<template>
  <validation-observer
    ref="validationObserver"
    tag="div"
    class="constructor-fields"
  >
    <div class="_grid">
      <validation-provider
        v-slot="{ errors }"
        slim
        rules="required"
        :name="$t('Recipient name')"
      >
        <div
          ref="recipientAnchor"
          class="_form-field"
        >
          <label
            for="constructor-recipient"
            class="-required"
          >
            {{ $t('Recipient name') }}
          </label>

          <SfInput
            v-model="recipient"
            name="constructor-recipient"
            :required="true"
            :placeholder="$t('e.g. Emma')"
            :valid="!errors.length"
            :error-message="errors[0]"
          />
        </div>
      </validation-provider>

      <label class="-full">
        <input v-model="emailToMe" type="checkbox">
        {{ $t("Email it to me instead — I'll give it in person") }}
      </label>
      <validation-provider v-if="value.emailToMe" v-slot="{ errors }" slim rules="required|email" :name="$t('Your email')">
        <div ref="buyerEmailAnchor" class="_form-field">
          <label for="constructor-buyer-email" class="-required">{{ $t('Your email') }}</label>
          <SfInput v-model.trim="buyerEmail" name="constructor-buyer-email" type="email" autocomplete="email" :required="true" :valid="!errors.length" :error-message="errors[0]" />
        </div>
      </validation-provider>

      <validation-provider
        v-if="!value.emailToMe"
        v-slot="{ errors }"
        slim
        rules="required|email"
        :name="$t('Recipient email address')"
      >
        <div
          ref="emailAnchor"
          class="_form-field"
        >
          <label
            for="constructor-email"
            class="-required"
          >
            {{ $t('Recipient email address') }}
          </label>

          <SfInput
            v-model.trim="email"
            name="constructor-email"
            type="email"
            autocomplete="email"
            placeholder="emma@example.com"
            :required="true"
            :valid="!errors.length"
            :error-message="errors[0]"
          />
        </div>
      </validation-provider>

      <validation-provider
        v-slot="{ errors }"
        slim
        rules="required"
        :name="$t('Sender name')"
      >
        <div
          ref="senderAnchor"
          class="_form-field"
        >
          <label
            for="constructor-sender"
            class="-required"
          >
            {{ $t('Sender name') }}
          </label>

          <SfInput
            v-model="sender"
            name="constructor-sender"
            autocomplete="name"
            :placeholder="$t('e.g. Grandma Sue')"
            :required="true"
            :valid="!errors.length"
            :error-message="errors[0]"
          />
        </div>
      </validation-provider>

      <p class="_help -full">
        {{ $t("We'll send a purchase confirmation to your order email.") }}
      </p>

      <div class="_custom-message-container -full">
        <label for="constructor-message">
          {{ $t('Custom message') }}

          <span class="_optional">
            {{ $t('(optional)') }}
          </span>
        </label>

        <textarea
          id="constructor-message"
          v-model="message"
          class="_custom-message"
          :maxlength="messageLimit"
          rows="4"
          :placeholder="messagePlaceholder"
        />

        <span class="_characters-remaining">
          {{ $t('Characters Remaining: {n}', { n: messageLimit - message.length }) }}
        </span>
      </div>
    </div>

    <div
      ref="timezoneAnchor"
      class="_delivery"
    >
      <constructor-delivery
        :value="value"
        :timezone-options="timezoneOptions"
        :christmas-available="christmasAvailable"
        :date-error="dateError"
        :christmas-error="christmasError"
        :delivery-label="deliveryLabel"
        @input="$emit('input', $event)"
      />
    </div>

    <SfButton
      type="button"
      class="_submit color-primary sf-button--full-width"
      data-submit
      :disabled="!ready || submitting"
      @click="onSubmit"
    >
      {{ $t('Add to Cart · {value}', { value: amount }) }}
    </SfButton>
  </validation-observer>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, PropType, ref, shallowRef, watch } from 'vue';
import { ValidationObserver, ValidationProvider } from 'vee-validate';
import { SfButton, SfInput } from '@storefront-ui/vue';
import { useI18n } from '@vue-storefront/core/application-services';
import { ConstructorTimezoneOption, validConstructorDate } from 'src/modules/gift-card/helpers/constructor-timezones';
import { getFieldAnchorName, useFormValidation } from 'theme/helpers/use-form-validation';
import ConstructorDelivery from './ConstructorDelivery.vue';

export interface CardPersonalization {
  recipient: string;
  email: string;
  emailToMe: boolean;
  buyerEmail: string;
  sender: string;
  message: string;
  delivery: 'now' | 'christmas' | 'date';
  deliveryDate: string;
  timezone: string;
}

const MESSAGE_LIMIT = 240;

export default defineComponent({
  name: 'ConstructorFields',
  components: {
    SfButton,
    SfInput,
    ConstructorDelivery,
    ValidationObserver,
    ValidationProvider
  },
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
    christmasError: { type: Boolean, default: false },
    deliveryLabel: {
      type: String,
      required: true
    },
    messagePlaceholder: {
      type: String,
      required: true
    },
    ready: {
      type: Boolean,
      required: true
    },
    submitting: {
      type: Boolean,
      required: true
    },
    amount: {
      type: String,
      default: ''
    }
  },
  setup (props, { emit }) {
    const i18n = useI18n();
    const validationObserver = shallowRef<InstanceType<typeof ValidationObserver> | null>(null);
    const recipientAnchor = ref<HTMLElement | null>(null);
    const emailAnchor = ref<HTMLElement | null>(null);
    const buyerEmailAnchor = ref<HTMLElement | null>(null);
    const senderAnchor = ref<HTMLElement | null>(null);
    const timezoneAnchor = ref<HTMLElement | null>(null);
    const dateError = ref(false);
    watch(() => [props.value.deliveryDate, props.value.timezone], () => { dateError.value = false; });
    const { validateAndGoToFirstError } = useFormValidation(validationObserver, () => ({
      [getFieldAnchorName(i18n.t('Recipient name').toString())]: recipientAnchor.value,
      [getFieldAnchorName(i18n.t('Recipient email address').toString())]: emailAnchor.value,
      [getFieldAnchorName(i18n.t('Your email').toString())]: buyerEmailAnchor.value,
      [getFieldAnchorName(i18n.t('Sender name').toString())]: senderAnchor.value,
      [getFieldAnchorName(i18n.t('Delivery date').toString())]: timezoneAnchor.value,
      [getFieldAnchorName(i18n.t('Recipient time zone').toString())]: timezoneAnchor.value
    }));

    function field<K extends keyof CardPersonalization> (key: K) {
      return computed({
        get: () => props.value[key],
        set: (value: CardPersonalization[K]) => emit('input', { ...props.value, [key]: value })
      });
    }

    async function onSubmit () {
      const valid = await validateAndGoToFirstError();
      dateError.value = props.value.delivery === 'date' && !!props.value.timezone && !validConstructorDate(props.value.deliveryDate, props.value.timezone, new Date());
      if (dateError.value && valid) timezoneAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (valid && !dateError.value) {
        emit('submit');
        await nextTick();
        if (props.christmasError) timezoneAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    return {
      messageLimit: MESSAGE_LIMIT,
      recipient: field('recipient'),
      email: field('email'),
      emailToMe: field('emailToMe'),
      buyerEmail: field('buyerEmail'),
      sender: field('sender'),
      message: field('message'),
      validationObserver,
      recipientAnchor,
      emailAnchor,
      buyerEmailAnchor,
      senderAnchor,
      timezoneAnchor,
      onSubmit,
      dateError
    };
  }
});
</script>

<style lang="scss" scoped>
@import '~@storefront-ui/shared/styles/helpers/breakpoints';
@import './form';

$message-height: 7rem;

.constructor-fields {
  @include constructor-form;

  ._grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--spacer-base) var(--spacer-lg);
    align-items: start;

    .-full {
      grid-column: 1 / -1;
    }
  }

  ._help {
    margin: 0;
  }

  label {
    display: block;
    font-size: var(--customization-option-label-size, var(--font-base));
    font-weight: var(--customization-option-label-weight, var(--font-bold));

    &.-required::after {
      color: var(--customization-option-required-field-mark-color);
      content: "*";
    }
  }

  ._optional {
    color: var(--c-text-muted);
    font-size: var(--font-sm);
    font-weight: var(--font-normal);
  }

  ._form-field .sf-input {
    --input-width: 100%;

    margin-top: var(--spacer-xs);
  }

  ._custom-message {
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: $message-height;
    margin-top: var(--spacer-xs);
    padding: var(--spacer-xs) var(--spacer-sm);
    border: $constructor-border-width solid var(--c-light);
    font-family: var(--font-family-primary);
    resize: none;
  }

  ._characters-remaining {
    display: block;
    margin-top: var(--spacer-2xs);
    color: var(--c-text-muted);
    font-size: var(--font-sm);
  }

  ._delivery {
    margin-top: var(--spacer-lg);
  }

  ._submit {
    margin-top: var(--spacer-lg);
  }

  @include for-mobile {
    ._grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
