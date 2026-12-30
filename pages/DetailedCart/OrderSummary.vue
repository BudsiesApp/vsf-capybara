<template>
  <div class="detailed-cart-order-summary">
    <SfHeading
      title="Totals"
      :level="2"
      class="sf-heading--left sf-heading--no-underline title"
    />
    <MPriceSummary
      ref="priceSummary"
      :is-large="true"
      @coupon-removed="focusCouponInput"
    />

    <div class="actions">
      <APromoCode
        ref="promoCode"
        :allow-promo-code-removal="false"
        @coupon-applied="focusCouponRemovalButton"
      >
        <template #bottom-helper-text="{ isCouponApplied }">
          <p class="_helper-text" v-if="!isCouponApplied">
            {{ $t('Please apply gift certificates during checkout (next step)') }}
          </p>
        </template>
      </APromoCode>

      <ExpressCheckoutButtons class="_express-checkout" />

      <SfButton
        class="sf-button--full-width actions__button _checkout-button color-secondary"
        @click="goToCheckout"
      >
        {{ $t('Go to checkout') }}
      </SfButton>
    </div>

    <SfLoader v-if="isTotalsLoaderActive" :loading="isTotalsLoaderActive" />
  </div>
</template>
<script>
import { nextTick, ref } from 'vue';
import {
  SfLoader,
  SfHeading,
  SfButton
} from '@storefront-ui/vue';
import { localizedRoute } from '@vue-storefront/core/lib/multistore';
import { mapActions, mapGetters } from 'vuex'

import { registerModule } from '@vue-storefront/core/lib/modules'
import { Braintree } from 'src/modules/payment-braintree';
import { IS_CART_UPDATING } from '@vue-storefront/core/modules/cart';

import APromoCode from 'theme/components/atoms/a-promo-code.vue';
import MPriceSummary from 'theme/components/molecules/m-price-summary.vue';
import ExpressCheckoutButtons from 'theme/components/checkout/express-checkout-buttons.vue';

export default {
  name: 'OrderSummary',
  components: {
    ExpressCheckoutButtons,
    MPriceSummary,
    SfLoader,
    APromoCode,
    SfHeading,
    SfButton
  },
  beforeMount () {
    registerModule(Braintree)
  },
  setup () {
    const priceSummary = ref(null);
    const promoCode = ref(null);

    const focusCouponRemovalButton = () => {
      nextTick(() => {
        priceSummary.value?.focusCouponRemovalButton();
      });
    };

    const focusCouponInput = () => {
      nextTick(() => {
        promoCode.value?.focusCouponInput();
      });
    };

    return {
      priceSummary,
      promoCode,
      focusCouponRemovalButton,
      focusCouponInput
    };
  },
  computed: {
    ...mapGetters({
      isCartUpdating: IS_CART_UPDATING,
      isTotalsSettling: 'cart/isTotalsSettling',
      paymentTotals: 'cart/getPaymentTotals'
    }),
    isTotalsLoaderActive () {
      return this.isCartUpdating || (this.isTotalsSettling && !this.paymentTotals);
    }
  },
  methods: {
    ...mapActions('ui', {
      openModal: 'openModal'
    }),
    goToCheckout () {
      this.$router.push(localizedRoute({ name: 'checkout' }));
    }
  }
};
</script>
<style lang="scss" scoped>
@import "~@storefront-ui/vue/styles";

.detailed-cart-order-summary {
  position: relative;
  background: var(--c-light);
  padding: var(--spacer-xl);

  --heading-title-margin: 0 0 var(--spacer-base) 0;

  .title {
    @include for-desktop {
      --heading-title-margin: 0 0 var(--spacer-2xl) 0;
      --heading-title-font-size: var(--h3-font-size);
      --heading-title-font-weight: var(--font-semibold);
    }
  }
  ._total-notes{
    text-align: right;
    font-size: var(--font-sm);

    @include for-desktop {
      font-size: var(--font-base);
    }
  }

  .actions {
    margin-top: var(--spacer-lg);

    ._express-checkout {
      margin-top: var(--spacer-sm);
    }

    &__button {
      margin: var(--spacer-sm) 0;
      &--secondary {
        margin: 0 0 0 var(--spacer-xs);
        text-align: left;
      }
    }
  }
  .promo-code {
    padding: 0;
  }

  ._helper-text {
    margin: var(--spacer-xs) 0 0;
    font-size: var(--font-2xs);
    font-weight: var(--font-medium);
  }

  .sf-loader {
    position: absolute;
    top: 0;
    left: 0;
    opacity: 0.5;
  }
}
</style>
