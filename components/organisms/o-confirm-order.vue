<template>
  <div class="o-confirm-order">
    <SfHeading
      ref="heading"
      :title="`${$t('Review')}`"
      :level="3"
      class="sf-heading--left sf-heading--no-underline title"
      tabindex="-1"
    />

    <SfAccordion :open="$t('Totals')" class="accordion mobile-only">
      <SfAccordionItem :header="$t('Contact')">
        <div class="accordion__item">
          <div class="accordion__content">
            <p class="content">
              {{ personalDetails.firstName }} {{ personalDetails.lastName }}
            </p>
            <p class="content">
              {{ personalDetails.emailAddress }}
            </p>
          </div>
          <SfButton
            class="sf-button--text color-secondary accordion__edit"
            @click="emitCheckoutEdit('personalDetails')"
          >
            {{ $t('Edit') }}
          </SfButton>
        </div>
      </SfAccordionItem>

      <SfAccordionItem :header="$t('Shipping')" v-if="!isVirtualCart">
        <div class="accordion__item">
          <div class="accordion__content">
            <p class="content">
              <span class="content__label">
                {{ shippingMethod }}
              </span>
              {{ shippingDetails.streetAddress }}
              {{ shippingDetails.apartmentNumber }},
              {{ shippingDetails.zipCode }}
              <br>
              {{ shippingDetails.city }}, {{ shippingDetails.country }}
            </p>
            <p class="content" v-if="shippingDetails.phoneNumber">
              {{ shippingDetails.phoneNumber }}
            </p>
          </div>
          <SfButton
            class="sf-button--text color-secondary accordion__edit"
            @click="emitCheckoutEdit('shipping')"
          >
            {{ $t('Edit') }}
          </SfButton>
        </div>
      </SfAccordionItem>

      <SfAccordionItem :header="$t('Billing address')">
        <div class="accordion__item accordion__item__billing-address">
          <div class="accordion__content">
            <p class="content">
              {{ paymentDetails.streetAddress }}
              {{ paymentDetails.apartmentNumber }},
              {{ paymentDetails.zipCode }}
              <br>
              {{ paymentDetails.city }}, {{ paymentDetails.country }}
            </p>
            <p class="content" v-if="paymentDetails.phoneNumber">
              {{ paymentDetails.phoneNumber }}
            </p>
          </div>
          <SfButton
            class="sf-button--text color-secondary accordion__edit"
            @click="emitCheckoutEdit('payment')"
          >
            {{ $t('Edit') }}
          </SfButton>
        </div>
      </SfAccordionItem>

      <SfAccordionItem :header="$t('Order details')">
        <div class="accordion__item">
          <transition name="fade">
            <div class="accordion__content">
              <SfCollectedProduct
                v-for="product in productsInCart"
                :key="getCartItemKey(product)"
                v-model="product.qty"
                :image="getThumbnailForProduct(product)"
                :title="productTitle[getCartItemKey(product)] | htmlDecode"
                :regular-price="formatPrice(cartItemPriceDictionary[getCartItemKey(product)].regular)"
                :special-price="formatPrice(cartItemPriceDictionary[getCartItemKey(product)].special)"
                class="collected-product"
              >
                <template #image="{image}">
                  <SfImage
                    :src="image"
                    alt=""
                    width="140"
                    height="140"
                    class="sf-collected-product__image"
                  />
                </template>

                <template #configuration>
                  <m-gift-card-details
                    v-if="getGiftCardDetails(product)"
                    :details="getGiftCardDetails(product)"
                    mode="checkout"
                  />
                  <cart-item-configuration
                    v-else
                    :customizations="product.customizations"
                    :customization-state="(product.extension_attributes || {}).customization_state"
                    :product-options="getCartItemOptions(product)"
                    :estimated-shipment="(product.extension_attributes || {}).estimated_shipment"
                  />
                </template>
                <template #actions>
                  <div>
                    <div class="collected-product__action">
                      {{ $t('Quantity') }}:
                      <span class="product__qty">{{ product.qty }}</span>
                    </div>
                  </div>
                </template>
                <template #input>
                  <span />
                </template>
                <template #more-actions>
                  <span />
                </template>
                <template #remove>
                  <span />
                </template>
              </SfCollectedProduct>
            </div>
          </transition>
        </div>
      </SfAccordionItem>

      <SfAccordionItem :header="$t('Totals')">
        <div class="accordion__content">
          <MPriceSummary />
        </div>
      </SfAccordionItem>
    </SfAccordion>

    <o-cart-items-table :cart-items="productsInCart" />

    <div class="_promo-code-container mobile-only">
      <SfHeading
        :title="$t('Discount code')"
        :level="3"
        class="sf-heading--left sf-heading--no-underline title"
      />

      <APromoCode
        :allow-promo-code-removal="false"
        :disabled="isCheckoutInProgress"
      />
    </div>

    <div class="totals desktop-only">
      <div class="totals__element">
        <APromoCode
          :allow-promo-code-removal="false"
          :disabled="isCheckoutInProgress"
        />
      </div>
      <MPriceSummary class="totals__element" />
    </div>
    <SfHeading
      id="payment-method-heading"
      :title="$t('Payment method')"
      :level="3"
      class="sf-heading--left sf-heading--no-underline title"
    />
    <div class="form">
      <OGiftCardPayment
        :cart-items="cartItems"
        :disabled="isCheckoutInProgress"
      />

      <div class="form__radio-group" role="group" aria-labelledby="payment-method-heading">
        <component
          v-for="method in filteredPaymentMethods"
          :key="method.code"
          :ref="method.code"
          :braintree-client="braintreeClient"
          :is="componentsByMethodCode[method.code]"
          :show-content="payment.paymentMethod === method.code"
          :is-order-placement-disabled="isPlaceOrderButtonDisabled"
          @success="placeOrder"
          @cancelled="isCheckoutInProgress = false"
        >
          <template>
            <SfRadio
              v-model="payment.paymentMethod"
              :label="method.title ? method.title : method.name"
              :value="method.code"
              :disabled="isPaymentMethodSelectorDisabled"
              name="payment-method"
              class="form__radio payment-method"
            >
              <template v-if="method.icon" #label>
                <div class="_method-label">
                  <img
                    alt=""
                    :src="method.icon"
                    class="_method-icon"
                  >

                  <div class="sf-radio__label">
                    {{ method.title }}
                  </div>
                </div>
              </template>
            </SfRadio>

            <div class="_method-hint" v-if="showMethodHint(method)">
              {{ method.hint }}
            </div>
          </template>
        </component>
      </div>
    </div>

    <div
      v-if="isShippingMethodUnavailable"
      class="shipping-notice"
      role="alert"
      aria-atomic="true"
    >
      <p>
        {{ $t('The selected shipping method is no longer available. Please review your shipping details.') }}
      </p>
      <SfButton
        type="button"
        class="-small"
        @click="emitCheckoutEdit('shipping')"
      >
        {{ $t('Edit shipping') }}
      </SfButton>
    </div>
    <div class="actions">
      <CheckoutTotalsRetry />
      <SfButton
        ref="placeOrderButton"
        v-show="showPlaceOrderButton"
        class="sf-button--full-width actions__button place-order-btn"
        :disabled="isPlaceOrderButtonDisabled"
        @click="onPlaceOrder"
      >
        {{ $t('Place the order') }}
      </SfButton>

      <PaymentPayPal
        v-if="showPaymentPayPal"
        :braintree-client="braintreeClient"
        :show-content="true"
        :is-order-placement-disabled="isPlaceOrderButtonDisabled"
        :funding-sources="paymentPayPalFundingSources"
        @success="placeOrder"
      />
    </div>

    <template v-if="privacyPolicyLinks.length">
      <component
        :is="linkComponent.component"
        :key="linkComponent.key"
        v-for="linkComponent in privacyPolicyLinks"
      />
    </template>
  </div>
</template>
<script>
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { mapGetters, mapActions } from 'vuex';
import { mapMobileObserver } from '@storefront-ui/vue/src/utilities/mobile-observer';
import {
  SfRadio,
  SfIcon,
  SfImage,
  SfPrice,
  SfTable,
  SfButton,
  SfHeading,
  SfAccordion,
  SfCollectedProduct
} from '@storefront-ui/vue';

import { getThumbnailForProduct } from '@vue-storefront/core/modules/cart/helpers';
import { registerModule } from '@vue-storefront/core/lib/modules';
import { OrderModule, ORDER_CONFLICT_EVENT } from '@vue-storefront/core/modules/order';
import { ORDER_ERROR_EVENT } from '@vue-storefront/core/modules/checkout';
import { requirePaymentTotals } from '@vue-storefront/core/modules/checkout/helpers/require-payment-totals';
import { OrderReview } from '@vue-storefront/core/modules/checkout/components/OrderReview';
import { Payment } from '@vue-storefront/core/modules/checkout/components/Payment';
import {
  AdditionalContentOutlet,
  useAdditionalContent
} from '@vue-storefront/core/additional-content';
import { CartItemConfiguration, getCustomizationSystemThumbnail } from 'src/modules/customization-system';
import {
  IS_COUPON_PROCESSING,
  IS_TOTALS_SYNCING,
  IS_PAYMENT_METHODS_SYNCING,
  IS_SHIPPING_METHODS_SYNCING,
  IS_SHIPPING_METHODS_SYNCING_ERROR,
  CART_ITEM_LOCALIZED_PRICE_DICTIONARY
} from '@vue-storefront/core/modules/cart';
import getCartItemKey from '@vue-storefront/core/modules/cart/helpers/get-cart-item-key.function';

import { GET_ACTIVE_CURRENCY } from 'src/modules/currency';
import { AFFIRM_MODAL_CLOSED } from 'src/modules/payment-affirm/types/AffirmCheckoutEvents';
import { PaymentPayPal, getComponentByMethodCode, supportedMethodsCodes as braintreeSupportedMethodsCodes } from 'src/modules/payment-braintree';
import { PAYMENT_ERROR_EVENT, PriceHelper } from 'src/modules/shared';
import { SupportedMethodCodes as AmazonSupportedMethodCodes } from 'src/modules/vsf-amazon-pay';

import { createSmoothscroll } from 'theme/helpers';
import { getCartItemGiftCardDetails } from 'src/modules/gift-card/helpers/gift-card-details';
import { getCartItemOptions } from 'theme/helpers/get-cart-item-options.function';
import { getCartItemTitle } from 'theme/helpers/get-cart-item-title.function';

import APromoCode from 'theme/components/atoms/a-promo-code';
import MPriceSummary from 'theme/components/molecules/m-price-summary';
import MGiftCardDetails from 'theme/components/molecules/m-gift-card-details.vue';
import OCartItemsTable from 'theme/components/organisms/o-cart-items-table';
import OGiftCardPayment from 'theme/components/organisms/o-gift-card-payment.vue';
import CheckoutTotalsRetry from 'theme/components/checkout/checkout-totals-retry.vue';

export default {
  name: 'OConfirmOrder',
  components: {
    APromoCode,
    CartItemConfiguration,
    CheckoutTotalsRetry,
    MGiftCardDetails,
    MPriceSummary,
    OCartItemsTable,
    OGiftCardPayment,
    SfRadio,
    SfIcon,
    SfImage,
    SfPrice,
    SfTable,
    SfButton,
    SfHeading,
    SfAccordion,
    SfCollectedProduct,
    PaymentPayPal
  },
  mixins: [OrderReview, Payment],
  inject: {
    imageHandlerService: { from: 'ImageHandlerService' }
  },
  setup () {
    return {
      privacyPolicyLinks: useAdditionalContent(
        AdditionalContentOutlet.PRIVACY_POLICY_LINKS
      )
    };
  },
  data () {
    return {
      isCheckoutInProgress: false,
      braintreeClient: undefined
    };
  },
  watch: {
    'payment.paymentMethod' () {
      this.onPaymentMethodChange()
    }
  },
  computed: {
    ...mapGetters({
      productsInCart: 'cart/getCartItems',
      isVirtualCart: 'cart/isVirtualCart',
      shippingDetails: 'checkout/getShippingDetails',
      shippingMethods: 'checkout/getShippingMethods',
      paymentDetails: 'checkout/getPaymentDetails',
      paymentMethods: 'checkout/getPaymentMethods',
      personalDetails: 'checkout/getPersonalDetails',
      isGiftCardProcessing: 'giftCard/isGiftCardProcessing'
    }),
    ...mapMobileObserver(),
    cartItemPriceDictionary () {
      return this.$store.getters[CART_ITEM_LOCALIZED_PRICE_DICTIONARY]
    },
    cartItems () {
      return this.$store.getters['cart/getCartItems'];
    },
    shippingMethod () {
      const shippingMethod = this.shippingMethods.find(
        method => this.shippingDetails.shippingMethod === method.method_code
      );

      if (!shippingMethod) {
        return '';
      }

      if (!shippingMethod.hasOwnProperty('method_name')) {
        return shippingMethod.carrier_title;
      }

      return shippingMethod.method_title;
    },
    paymentMethod () {
      const paymentMethod = this.paymentMethods.find(
        method => this.paymentDetails.paymentMethod === method.code
      );
      return paymentMethod ? paymentMethod.title : '';
    },
    showPlaceOrderButton () {
      return !this.isBraintreeMethodSelected ||
       (this.isBraintreeMethodSelected && !this.showPaymentPayPal);
    },
    componentsByMethodCode () {
      const componentsByMethodCode = {};

      this.paymentMethods.forEach((method) => {
        const componentByMethodCode = getComponentByMethodCode(method.code);
        componentsByMethodCode[method.code] = componentByMethodCode || 'div';
      })

      return componentsByMethodCode;
    },
    isBraintreeMethodSelected () {
      return Object.values(braintreeSupportedMethodsCodes).includes(this.paymentDetails.paymentMethod);
    },
    isSelectedShippingMethodAvailable () {
      const { shippingCarrier, shippingMethod } = this.shippingDetails;

      return this.shippingMethods.some((method) => {
        return method.carrier_code === shippingCarrier && method.method_code === shippingMethod;
      });
    },
    isShippingMethodConfirmed () {
      if (this.isVirtualCart) {
        return true;
      }

      return !this.$store.getters[IS_SHIPPING_METHODS_SYNCING] &&
        !this.$store.getters[IS_SHIPPING_METHODS_SYNCING_ERROR] &&
        this.isSelectedShippingMethodAvailable;
    },
    isShippingMethodUnavailable () {
      return !!this.productsInCart.length &&
        !this.$store.getters[IS_SHIPPING_METHODS_SYNCING] &&
        !this.isShippingMethodConfirmed;
    },
    isPlaceOrderButtonDisabled () {
      return !this.productsInCart.length ||
        !this.$store.getters['cart/getPaymentTotals'] ||
        !this.isShippingMethodConfirmed ||
        this.isCheckoutInProgress ||
        this.isGiftCardProcessing ||
        !this.paymentDetails.paymentMethod ||
        this.$store.getters['cart/isCartLocked'] ||
        this.$store.getters[IS_COUPON_PROCESSING] ||
        this.$store.getters[IS_TOTALS_SYNCING] ||
        this.$store.getters[IS_PAYMENT_METHODS_SYNCING];
    },
    isPaymentMethodSelectorDisabled () {
      return this.isCheckoutInProgress ||
        this.$store.getters[IS_PAYMENT_METHODS_SYNCING] ||
        this.$store.getters['cart/isTotalsSettling'];
    },
    selectedCurrency () {
      return this.$store.getters[GET_ACTIVE_CURRENCY];
    },
    filteredPaymentMethods () {
      return this.paymentMethods.filter((method) => method.code !== AmazonSupportedMethodCodes.AMAZON_PAY);
    },
    productTitle () {
      const result = {};

      for (const cartItem of this.productsInCart) {
        const key = getCartItemKey(cartItem);
        result[key] = getCartItemTitle(cartItem);
      }

      return result;
    },
    showPaymentPayPal () {
      return [
        braintreeSupportedMethodsCodes.PAY_PAL,
        braintreeSupportedMethodsCodes.PAY_PAL_PAY_LATER
      ].includes(this.paymentDetails.paymentMethod);
    },
    paymentPayPalFundingSources () {
      if (!window.paypal) {
        return [];
      }

      if (this.paymentDetails.paymentMethod === braintreeSupportedMethodsCodes.PAY_PAL) {
        return [window.paypal.FUNDING.PAYPAL];
      }

      if (this.paymentDetails.paymentMethod === braintreeSupportedMethodsCodes.PAY_PAL_PAY_LATER) {
        return [window.paypal.FUNDING.PAYLATER];
      }

      return [];
    }
  },
  beforeCreate () {
    registerModule(OrderModule);
  },
  async beforeMount () {
    EventBus.$on(AFFIRM_MODAL_CLOSED, this.onAffirmModalClosedHandler);
    EventBus.$on(ORDER_ERROR_EVENT, this.onOrderErrorEventHandler);
    EventBus.$on(PAYMENT_ERROR_EVENT, this.onPaymentErrorEventHandler);
    EventBus.$on(ORDER_CONFLICT_EVENT, this.onOrderConflictEventHandler);

    this.braintreeClient = await this.$store.dispatch('braintree/createBraintreeClient');
  },
  beforeDestroy () {
    EventBus.$off(AFFIRM_MODAL_CLOSED, this.onAffirmModalClosedHandler);
    EventBus.$off(ORDER_ERROR_EVENT, this.onOrderErrorEventHandler)
    EventBus.$off(PAYMENT_ERROR_EVENT, this.onPaymentErrorEventHandler);
    EventBus.$off(ORDER_CONFLICT_EVENT, this.onOrderConflictEventHandler);
  },
  methods: {
    emitCheckoutEdit (section) {
      EventBus.$emit('checkout-before-edit', section);
    },
    ...mapActions('ui', {
      openModal: 'openModal'
    }),
    formatPrice (price) {
      return PriceHelper.formatPrice(price, this.selectedCurrency.symbol);
    },
    getCartItemOptions,
    getGiftCardDetails: getCartItemGiftCardDetails,
    getThumbnailForProduct (product) {
      const customizationSystemThumbnail =
        getCustomizationSystemThumbnail(
          product.customizations,
          product.extension_attributes?.customization_state,
          this.imageHandlerService
        );

      if (customizationSystemThumbnail) {
        return customizationSystemThumbnail;
      }

      if (product.thumbnail && product.thumbnail.includes('://')) {
        return product.thumbnail;
      }

      return getThumbnailForProduct(product);
    },
    onFailure (response) {
      this.$store.dispatch('notification/spawnNotification', {
        type: 'danger',
        message: this.$t(response.result),
        action1: { label: this.$t('OK') }
      });
    },
    onAffirmModalClosedHandler () {
      this.isCheckoutInProgress = false;
    },
    onOrderErrorEventHandler () {
      this.isCheckoutInProgress = false;
    },
    onOrderConflictEventHandler () {
      this.isCheckoutInProgress = false;
    },
    onPaymentErrorEventHandler (hideNotification) {
      this.isCheckoutInProgress = false;

      if (hideNotification) {
        return;
      }

      this.$store.dispatch('notification/spawnNotification', {
        type: 'danger',
        message: this.$t('Something went wrong. Please try another payment method'),
        action1: { label: this.$t('OK') }
      });
    },
    getCartItemKey (cartItem) {
      return getCartItemKey(cartItem);
    },
    onPaymentMethodChange () {
      EventBus.$emit('checkout-after-paymentMethodChanged', this.payment);
      this.changePaymentMethod();
    },
    scrollToPlaceOrderButton () {
      const placeOrderButton = this.$refs.placeOrderButton?.$el;

      if (!placeOrderButton) {
        return;
      }

      placeOrderButton.scrollIntoView({ behavior: 'smooth', block: 'end' });
    },
    placeOrder () {
      if (!this.isShippingMethodConfirmed) {
        this.isCheckoutInProgress = false;
        return;
      }

      OrderReview.methods.placeOrder.call(this);
    },
    onPlaceOrder () {
      if (this.isCheckoutInProgress || !this.isShippingMethodConfirmed || !requirePaymentTotals(this.$store)) {
        return;
      }

      this.scrollToPlaceOrderButton();
      this.isCheckoutInProgress = true;

      if (!this.isBraintreeMethodSelected) {
        this.placeOrder();
        return;
      }

      this.$refs[this.paymentDetails.paymentMethod][0].doPayment();
    },
    showMethodHint (method) {
      return method.hint && this.paymentDetails.paymentMethod === method.code;
    }
  },
  mounted () {
    createSmoothscroll(document.documentElement.scrollTop || document.body.scrollTop, 0);
    this.$refs.heading.$el.focus();
  }
};
</script>
<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";

.title {
  --heading-padding: var(--spacer-base) 0;
  @include for-desktop {
    --heading-padding: var(--spacer-xl) 0 var(--spacer-base) 0;
  }
}

._method-hint {
  margin-top: var(--spacer-sm);
  font-size: var(--font-sm);
  color: var(--c-text);
}

._method-label {
  display: flex;
  align-items: flex-end;

 ._method-icon {
   height: 1.5rem;
   margin-right: var(--spacer-sm);
   align-self: flex-start;
 }
}

.shipping-notice {
  margin: var(--spacer-base) 0 0;

  p {
    margin: 0 0 var(--spacer-sm);
  }
}

.totals {
  display: flex;
  justify-content: space-between;
  &__element {
    display: flex;
    justify-content: space-between;
    flex-direction: column;
    flex-basis: 50%;
    max-width: 18.75rem;

    &:first-child {
      margin-right: var(--spacer-base);
    }
  }
  &__terms {
    &--link {
      margin: 0 0 0 0.4em;
    }
  }
}
.button {
  cursor: pointer;
}
.property {
  margin: 0 0 var(--spacer-base) 0;
  --property-value-font-weight: var(--font-semibold);
  --property-value-font-size: var(--font-base);
  @include for-desktop {
    margin: 0 0 var(--spacer-sm) 0;
    &__total {
      padding: var(--spacer-base) 0 0 0;
    }
  }
}
.divider {
  --divider-border-color: var(--c-white);
  --divider-width: 100%;
  --divider-margin: 0 0 var(--spacer-base) 0;
}
.accordion {
  position: relative;
  margin: 0 calc(var(--spacer-sm) * -1);
}
.accordion {
  --accordion-item-content-padding: 0;
  --collected-product-padding: 0;
  --collected-product-image-background: var(--c-white);
  --heading-padding: 0;
  --accordion-item-content-font-size: var(--font-sm);
  &__item {
    position: relative;

    &__billing-address {
      .accordion__content:first-child .content {
        padding-right: 2.5em;
      }
    }
  }
  &__content {
    flex: 1;
    padding: var(--spacer-sm);
  }
  &__edit {
    flex: unset;
    position: absolute;
    right: var(--spacer-base);
    top: var(--spacer-base);
  }
}
.collected-product {
  padding: var(--spacer-sm) 0;
  &:not(:last-of-type) {
    border: 1px solid var(--c-primary);
    border-width: 0 0 1px 0;
  }
  &__action, &__option {
    font-size: var(--font-sm);
  }
  &__action {
    margin-top: var(--spacer-sm);
  }

  &__option {
    font-size: var(--font-xs);

    &__icon {
      display: inline-block;
    }
  }
}
::v-deep .sf-collected-product {
  &__title {
    --collected-product-title-font-size: var(--font-sm);
    --collected-product-title-font-weight: var(--font-semibold);
  }
}
.content {
  margin: 0 0 var(--spacer-base) 0;
  color: var(--c-text);
  &__label {
    font-weight: 400;
  }

  &:last-child {
    margin: 0;
  }
}
.actions {
  margin: var(--spacer-base) 0;
  &__button {
    &:first-child {
      --button-height: 4.0625rem;
    }
    &--secondary {
      margin: var(--spacer-base) 0;
    }
  }
  @include for-desktop {
    display: flex;
  }
}
a {
  color: var(--c-text);
  &:hover {
    color: var(--c-primary);
  }
}
.no-flex {
  flex: unset;
}
.promo-code {
  &.mobile-only {
    max-width: 100%;
    width: 20rem;
  }
}

.accordion,
._promo-code-container {
  margin-bottom: var(--spacer-sm);
}

._promo-code-container {
  ::v-deep {
    .a-promo-code__form {
      margin-top: 0;
    }
  }
}
.california-privacy-notice-link {
  --privacy-notice-link-display: inline;
}

@include for-desktop {
  .place-order-btn {
    width: 50%;
  }

  ._method-hint {
    margin-left: calc(var(--spacer-xl) + var(--spacer-sm));
  }
}
</style>
