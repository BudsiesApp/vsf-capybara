<template>
  <validation-observer
    ref="validationObserver"
    tag="div"
    class="o-shipping"
  >
    <SfHeading
      ref="heading"
      :title="`${$t('Shipping address')}`"
      :level="3"
      class="sf-heading--left sf-heading--no-underline title"
      tabindex="-1"
    />
    <div class="form" :disabled="isAddressFormDisabled">
      <SfCheckbox
        v-if="currentUser && hasDefaultShippingAddress"
        v-model="shipToMyAddress"
        :disabled="isShippingAddressLocked"
        class="form__element form__checkbox -always-enabled"
        name="shipToMyAddress"
        :label="$t('Ship to my default address')"
      />
      <OBaseAddressForm
        ref="baseAddressForm"
        v-model="shipping"
        :is-form-fields-disabled="isAddressFormDisabled"
        :get-field-anchor-name="getFieldAnchorName"
        @country-changed="onChangeCountry"
        @zip-code-blur="onZipCodeBlur"
        @address-autocompleted="changeCountry"
      />
    </div>
    <SfHeading
      id="shipping-method-heading"
      :title="$t('Shipping method')"
      :level="3"
      class="sf-heading--left sf-heading--no-underline title"
    />
    <div class="form">
      <div v-if="isShippingMethodsAvailable" class="form__radio-group" role="group" aria-labelledby="shipping-method-heading">
        <SfRadio
          v-for="method in shippingMethods"
          :key="method.method_code"
          v-model="shipping.shippingMethod"
          :value="method.method_code"
          :disabled="isShippingMethodsSyncing"
          name="shipping-method"
          class="form__radio shipping"
          @input="changeShippingMethod()"
        >
          <template #label>
            <div class="sf-radio__label shipping__label">
              <div>{{ getCarrierTitle(method) }}</div>
              <div class="shipping__label-price">
                {{ formatPrice(method.amount) }}
              </div>
            </div>
          </template>

          <template #details v-if="getMethodTitle(method)">
            <p>{{ getMethodTitle(method) }}</p>
          </template>
        </SfRadio>
        <p class="shipping__note">
          {{ $t('Our service is not responsible for local tariffs or duties on international shipments') }}
        </p>
      </div>
      <div
        v-else-if="isShippingMethodsLoading"
        class="shipping__loader"
      >
        <SfLoader :loading="true" />
      </div>
      <div
        v-else-if="isShippingMethodsSyncingError"
        class="shipping__feedback"
      >
        <p
          role="alert"
          aria-atomic="true"
        >
          {{ $t('Error while loading shipping methods') }}
        </p>
        <SfButton
          type="button"
          class="-small shipping__retry"
          @click="retryShippingMethods"
        >
          {{ $t('Retry') }}
        </SfButton>
      </div>
      <p
        v-else
        class="shipping__feedback"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {{ $t('No shipping methods are available for this address.') }}
      </p>
      <p
        v-if="saveError"
        class="shipping__save-error"
        role="alert"
        aria-atomic="true"
      >
        {{ saveError }}
      </p>
      <div class="form__action">
        <SfButton
          ref="submitStepButton"
          class="sf-button--full-width form__action-button"
          :disabled="isContinueButtonDisabled"
          @click="saveDataToCheckout"
        >
          {{ $t('Continue to payment') }}
        </SfButton>
        <SfButton
          type="submit"
          class="sf-button--full-width sf-button--text form__action-button form__action-button--secondary"
          @click="emitCheckoutEdit('personalDetails')"
        >
          {{ $t('Edit contact') }}
        </SfButton>
      </div>

      <template v-if="privacyPolicyLinks.length">
        <component
          :is="linkComponent.component"
          :key="linkComponent.key"
          v-for="linkComponent in privacyPolicyLinks"
        />
      </template>
    </div>
  </validation-observer>
</template>
<script>
import { toRef, defineComponent, ref } from 'vue';
import {
  SfInput,
  SfRadio,
  SfButton,
  SfHeading,
  SfCheckbox,
  SfLoader
} from '@storefront-ui/vue';
import { ValidationObserver } from 'vee-validate';

import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import {
  IS_SHIPPING_METHODS_SYNCING,
  IS_SHIPPING_METHODS_SYNCING_ERROR
} from '@vue-storefront/core/modules/cart';
import { CHECKOUT_UPDATE_SHIPPING_DETAILS } from '@vue-storefront/core/modules/checkout/store/checkout/mutation-types';
import { Shipping } from '@vue-storefront/core/modules/checkout/components/Shipping';
import {
  AdditionalContentOutlet,
  useAdditionalContent
} from '@vue-storefront/core/additional-content';

import { createSmoothscroll } from 'theme/helpers';
import MMultiselect from 'theme/components/molecules/m-multiselect';
import { GET_ACTIVE_CURRENCY, GET_CURRENCY_EXCHANGE_RATE } from 'src/modules/currency';
import { PERSISTED_CUSTOMER_FIRST_NAME, PERSISTED_CUSTOMER_LAST_NAME, PERSISTED_CUSTOMER_PHONE_NUMBER, PERSISTED_CUSTOMER_SHIPPING_COUNTRY, PERSISTED_CUSTOMER_VAT_ID, SET_PERSISTED_CUSTOMER_FIRST_NAME, SET_PERSISTED_CUSTOMER_LAST_NAME, SET_PERSISTED_CUSTOMER_PHONE_NUMBER, SET_PERSISTED_CUSTOMER_SHIPPING_COUNTRY, SET_PERSISTED_CUSTOMER_VAT_ID } from 'src/modules/persisted-customer-data';
import { PriceHelper } from 'src/modules/shared';
import { useAddressValidation } from 'src/modules/address';
import { useCheckoutAddressSave } from 'theme/helpers/use-checkout-address-save';
import { useFormValidation, getFieldAnchorName } from 'theme/helpers/use-form-validation';
import OBaseAddressForm from './o-base-address-form.vue';

const States = require('@vue-storefront/i18n/resource/states.json');

export default defineComponent({
  name: 'OShipping',
  components: {
    SfInput,
    SfRadio,
    SfButton,
    SfHeading,
    SfCheckbox,
    SfLoader,
    MMultiselect,
    OBaseAddressForm,
    ValidationObserver
  },
  setup (_, context) {
    const validationObserver = ref(null);
    const baseAddressForm = ref(null);

    const { validateAddress, isValidating: isValidatingAddress, completeValidation: completeAddressValidation } = useAddressValidation({ reuseLastResult: true });
    const { saveError, saveAddress } = useCheckoutAddressSave();

    const { validateAndGoToFirstError } = useFormValidation(
      validationObserver,
      () => baseAddressForm.value?.getFormValidationRefs() || {}
    );

    return {
      privacyPolicyLinks: useAdditionalContent(
        AdditionalContentOutlet.PRIVACY_POLICY_LINKS
      ),
      validateAddress,
      isValidatingAddress,
      completeAddressValidation,
      saveError,
      saveAddress,
      validateAndGoToFirstError,
      getFieldAnchorName,
      validationObserver,
      baseAddressForm
    };
  },
  mixins: [Shipping],
  data: () => {
    return {
      states: States,
      isSavingShippingDetails: false,
      isShippingAddressLocked: false,
      hasLeftShippingStep: false
    };
  },
  computed: {
    isShippingMethodsSyncing () {
      return this.$store.getters[IS_SHIPPING_METHODS_SYNCING];
    },
    isShippingMethodsSyncingError () {
      return this.$store.getters[IS_SHIPPING_METHODS_SYNCING_ERROR];
    },
    shippingMethodsDisplayState () {
      if (this.isShippingMethodsSyncing) {
        return 'loading';
      }

      if (this.isShippingMethodsSyncingError) {
        return 'error';
      }

      if (!this.shippingMethods.length) {
        return 'empty';
      }

      return 'available';
    },
    isShippingMethodsLoading () {
      return this.shippingMethodsDisplayState === 'loading';
    },
    isShippingMethodsAvailable () {
      return this.shippingMethodsDisplayState === 'available';
    },
    isContinueButtonDisabled () {
      return !this.shippingMethods.length ||
        this.isShippingMethodsSyncing ||
        this.isShippingMethodsSyncingError ||
        this.isValidatingAddress ||
        this.isSavingShippingDetails;
    },
    isAddressFormDisabled () {
      return this.shipToMyAddress || this.isShippingAddressLocked;
    },
    selectedCurrency () {
      return this.$store.getters[GET_ACTIVE_CURRENCY];
    },
    currencyExchangeRate () {
      return this.$store.getters[GET_CURRENCY_EXCHANGE_RATE];
    }
  },
  methods: {
    emitCheckoutEdit (section) {
      EventBus.$emit('checkout-before-edit', section);
    },
    focusSubmitStepButton () {
      const submitStepButton = this.$refs.submitStepButton;

      if (!submitStepButton) {
        return;
      }

      const submitStepButtonElement = submitStepButton.$el;

      submitStepButtonElement?.focus();
    },
    getCarrierTitle (method) {
      // It's the only way to separate M1 from M2
      if (method.hasOwnProperty('method_name')) {
        return method.method_title;
      }

      return method.carrier_title;
    },
    getMethodTitle (method) {
      if (method.hasOwnProperty('method_name')) {
        return method.method_name;
      }

      return method.method_title;
    },
    async onChangeCountry () {
      this.changeCountry();
    },
    onZipCodeBlur () {
      // Chrome also reports a blur when it removes the focused field. Closing the step must not store the address,
      // which can be the one of a signed-out customer.
      if (this.$route.hash !== '#shipping') {
        return;
      }

      this.changeCountry();
    },
    changeCountry () {
      this.updateCheckoutShippingAddress();
      EventBus.$emit('checkout-before-shippingMethods', this.shipping.country)
    },
    getDisplayedAddress () {
      const { shippingMethod, shippingCarrier, ...address } = this.shipping;

      return address;
    },
    isDisplayedAddress (address) {
      const displayedAddress = this.getDisplayedAddress();
      const keys = new Set([...Object.keys(address), ...Object.keys(displayedAddress)]);

      return [...keys].every((key) => address[key] === displayedAddress[key]);
    },
    updateCheckoutShippingAddress () {
      this.$store.commit(`checkout/${CHECKOUT_UPDATE_SHIPPING_DETAILS}`, this.getDisplayedAddress());
    },
    retryShippingMethods () {
      this.updateCheckoutShippingAddress();

      return this.$store.dispatch('cart/syncShippingMethods', {
        forceServerSync: true
      }).catch(() => undefined);
    },
    isSelectedShippingMethodAvailable ({ shippingMethod, shippingCarrier }) {
      return this.shippingMethods.some((method) => {
        return method.method_code === shippingMethod && method.carrier_code === shippingCarrier;
      });
    },
    isSubmittedAddressCurrent (submittedAddress) {
      return !this.hasLeftShippingStep &&
        this.isDisplayedAddress(submittedAddress) &&
        !this.isShippingMethodsSyncing &&
        !this.isShippingMethodsSyncingError;
    },
    async saveDataToCheckout () {
      if (this.isSavingShippingDetails) {
        return;
      }

      this.isSavingShippingDetails = true;
      this.saveError = '';

      try {
        const isFormValid = await this.validateAndGoToFirstError();

        if (this.hasLeftShippingStep || !isFormValid) {
          return;
        }

        const shippingRef = toRef(this, 'shipping');
        const shouldProceed = await this.validateAddress(shippingRef);

        if (this.hasLeftShippingStep) {
          return;
        }

        if (!shouldProceed) {
          this.isSavingShippingDetails = false;
          await this.$nextTick();
          this.focusSubmitStepButton();
          return;
        }

        this.completeAddressValidation();

        this.$store.commit(
          SET_PERSISTED_CUSTOMER_FIRST_NAME,
          this.shipping.firstName
        );

        this.$store.commit(
          SET_PERSISTED_CUSTOMER_LAST_NAME,
          this.shipping.lastName
        );

        this.$store.commit(
          SET_PERSISTED_CUSTOMER_PHONE_NUMBER,
          this.shipping.phoneNumber
        );

        this.$store.commit(
          SET_PERSISTED_CUSTOMER_SHIPPING_COUNTRY,
          this.shipping.country
        );

        this.$store.commit(
          SET_PERSISTED_CUSTOMER_VAT_ID,
          this.shipping.vat_id
        );

        const selectedShippingMethod = {
          shippingMethod: this.shipping.shippingMethod,
          shippingCarrier: this.shipping.shippingCarrier
        };

        const submittedAddress = this.getDisplayedAddress();

        this.isShippingAddressLocked = true;
        this.updateCheckoutShippingAddress();

        const save = await this.saveAddress({
          isStepLeft: () => this.hasLeftShippingStep,
          allowLookup: true
        });

        // A failed lookup has its own message.
        if (!save || !this.isSubmittedAddressCurrent(submittedAddress)) {
          return;
        }

        if (save.result !== 'saved') {
          this.saveError = save.errorMessage;
          return;
        }

        if (!this.isSelectedShippingMethodAvailable(selectedShippingMethod)) {
          return;
        }

        // The cart can change in another tab while the lookup or the save runs.
        if (this.$store.getters['cart/isShippingMethodsLookupOutdated']) {
          this.changeCountry();
          return;
        }

        this.sendDataToCheckout();
        this.$store.dispatch('cart/pullEstimatedShipments');
      } finally {
        this.isSavingShippingDetails = false;
        this.isShippingAddressLocked = false;
      }
    },
    fillLastUsedCustomerData () {
      const customerFirstName = this.$store
        .getters[PERSISTED_CUSTOMER_FIRST_NAME];
      const customerLastName = this.$store
        .getters[PERSISTED_CUSTOMER_LAST_NAME];
      const customerPhoneNumber = this.$store
        .getters[PERSISTED_CUSTOMER_PHONE_NUMBER];
      const customerShippingCountry = this.$store
        .getters[PERSISTED_CUSTOMER_SHIPPING_COUNTRY];
      const customerVatId = this.$store
        .getters[PERSISTED_CUSTOMER_VAT_ID];

      if (customerFirstName && !this.shipping.firstName) {
        this.shipping.firstName = customerFirstName;
      }

      if (customerLastName && !this.shipping.lastName) {
        this.shipping.lastName = customerLastName;
      }

      if (customerPhoneNumber && !this.shipping.phoneNumber) {
        this.shipping.phoneNumber = customerPhoneNumber;
      }

      if (customerVatId && !this.shipping.vat_id) {
        this.shipping.vat_id = customerVatId;
      }

      if (customerShippingCountry) {
        this.shipping.country = customerShippingCountry;
      }
    },
    formatPrice (price) {
      price = price * this.currencyExchangeRate;

      return PriceHelper.formatPrice(price, this.selectedCurrency.symbol);
    }
  },
  mounted () {
    createSmoothscroll(document.documentElement.scrollTop || document.body.scrollTop, 0);

    this.$refs.heading.$el.focus();
    this.fillLastUsedCustomerData();
    EventBus.$on('user-after-loggedin', this.fillLastUsedCustomerData);

    // By the next tick the form holds the address it displays, so the lookup is checked against that one.
    this.$nextTick(() => {
      if (!this.hasLeftShippingStep) {
        this.changeCountry();
      }
    });
  },
  beforeDestroy () {
    this.hasLeftShippingStep = true;
    EventBus.$off('user-after-loggedin', this.fillLastUsedCustomerData);
  }
});
</script>
<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";

.title {
  --heading-padding: var(--spacer-base) 0;

  @include for-desktop {
    --heading-padding: var(--spacer-xl) 0 var(--spacer-base) 0;
    &:last-of-type {
      --heading-padding: var(--spacer-xs) 0 var(--spacer-base) 0;
    }
  }
}
.form {
  &__group {
    display: flex;
    align-items: center;
  }
  &__action {
    margin: var(--spacer-base) 0;
    &-button {
      &:first-child {
        --button-height: 4.0625rem;
      }
      &--secondary {
        margin: var(--spacer-base) 0;
      }
    }
  }
  &__button {
    --button-width: 100%;
  }
  &__radio-group {
    flex: 0 0 100%;
  }
  &__element {
      margin: 0 0 var(--spacer-sm) 0;
  }

  &[disabled] {
    .form__element {
      &:not(.-always-enabled) {
        pointer-events: none;
        opacity: 0.75;
      }
    }
  }

  @include for-desktop {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--spacer-xl);
    margin: 0 var(--spacer-2xl) 0 0;

    &__element {
      flex: 0 0 100%;
      &--half {
        flex: 1 1 40%;
      }
    }
    &__action {
      flex: 0 0 100%;
      display: flex;
    }
    &__button {
      --button-width: auto;
    }
    &__radio-group {
      margin: 0;
    }
  }
}
.shipping {
  --radio-container-padding: var(--spacer-sm);

  &__loader {
    display: flex;
    justify-content: center;
    margin: var(--spacer-sm) 0;

    .sf-loader {
      width: 2rem;
      height: 2rem;
    }
  }

  &__save-error {
    flex: 0 0 100%;
    margin: var(--spacer-base) 0 0;
    color: var(--c-danger-variant);
  }

  &__feedback {
    margin: var(--spacer-sm) 0;

    p {
      margin: 0;
    }
  }

  &__retry {
    margin-top: var(--spacer-sm);
  }

  &__note {
    font-size: var(--font-sm);
    color: var(--c-dark-variant);
  }

  &__label {
    display: flex;
    justify-content: flex-start;
    align-items: flex-end;
    &-price {
      font-size: var(--font-lg);
      @include for-mobile {
        order: -1;
        margin: 0 var(--spacer-xs) 0 0;
      }
    }
  }
  &__description {
    --radio-description-margin: 0;
  }
  &__delivery {
    color: var(--c-text-muted);
    display: flex;
  }
  &__action {
    @include for-mobile {
      margin: 0 0 0 var(--spacer-xs);
    }
    &::before {
      content: "+";
    }
    &--is-active {
      --button-color: var(--c-primary);
      --button-transition: color 150ms linear;
      &::before {
        content: "-";
      }
    }
  }
  @include for-desktop {
    &__label {
      justify-content: space-between;
    }
    &__delivery {
      justify-content: space-between;
      max-width: 240px;
    }
  }
}

.california-privacy-notice-link {
  --privacy-notice-link-display: inline;
}
</style>
