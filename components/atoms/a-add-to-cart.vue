<template>
  <SfButton
    class="a-add-to-cart sf-button--full-width"
    :disabled="isProductDisabled"
    @click.native="addToCart"
  >
    {{ $t('Add to cart') }}
  </SfButton>
</template>

<script>
import { SfButton } from '@storefront-ui/vue';
import { formatProductMessages } from '@vue-storefront/core/filters/product-messages';
import { notifications } from '@vue-storefront/core/modules/cart/helpers';
import { mapGetters } from 'vuex';
import ServerError from 'src/modules/shared/types/server-error';

export default {
  name: 'AAddToCart',
  components: {
    SfButton
  },
  props: {
    product: {
      required: true,
      type: Object
    },
    disabled: {
      type: Boolean,
      default: false
    },
    qty: {
      type: Number,
      default: 1
    },
    additionalProducts: {
      type: Array,
      default: () => ([])
    }
  },
  computed: {
    ...mapGetters({
      isAddingToCart: 'cart/getIsAdding'
    }),
    isProductDisabled () {
      return (
        this.disabled ||
        formatProductMessages(this.product.errors) !== '' ||
        this.isAddingToCart
      );
    }
  },
  methods: {
    async addToCart () {
      try {
        const productsToAdd = [
          this.product,
          ...this.additionalProducts
        ].map((product) => {
          return Object.assign({}, product, { qty: this.qty })
        });

        // TODO using of `addItems` action lead to unpredictable behavior.
        // probably caused by synchronization logic.
        for (const product of productsToAdd) {
          const addResult = await this.$store.dispatch('cart/addItem', {
            productToAdd: product
          });

          addResult.clientNotifications.forEach(notificationData => {
            notificationData.type = 'info'
            notificationData.timeToLive = 10 * 1000

            this.$store.dispatch(
              'notification/spawnNotification',
              notificationData,
              { root: true }
            );
          });
        }
      } catch (error) {
        if (!(error instanceof ServerError)) {
          return;
        }

        this.$store.dispatch(
          'notification/spawnNotification',
          notifications.createNotification({ type: 'danger', message: error.message, timeToLive: 10 * 1000 }),
          { root: true }
        );
      }
    }
  }
};
</script>
