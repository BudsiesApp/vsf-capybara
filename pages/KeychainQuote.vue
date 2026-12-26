<template>
  <div id="keychain-quote">
    <o-keychain-quote-order-form
      :artwork-upload-url="artworkUploadUrl"
      :product="getCurrentProduct"
      :form-title="formTitle"
      v-if="getCurrentProduct && !isDataLoading"
    />

    <a-loading-spinner v-else />
  </div>
</template>

<script lang="ts">
import config from 'config';
import { htmlDecode } from '@vue-storefront/core/filters';
import { Logger } from '@vue-storefront/core/lib/logger';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';
import { PRODUCT_UNSET_CURRENT } from '@vue-storefront/core/modules/catalog/store/product/mutation-types';

import Product from 'core/modules/catalog/types/Product';

import ALoadingSpinner from 'theme/components/atoms/a-loading-spinner.vue';
import OKeychainQuoteOrderForm from 'theme/components/organisms/OBulkorders/o-keychain-quote-order-form.vue';

const ACRYLIC_KEYCHAIN_PRODUCT_SKU = 'keychainAcrylicBulkSample_bundle';

export default {
  name: 'KeychainQuote',
  props: {
    bundleProductSku: {
      type: String,
      required: true
    }
  },
  components: {
    ALoadingSpinner,
    OKeychainQuoteOrderForm
  },
  data () {
    return {
      isDataLoading: false,
      isLeavePage: false
    };
  },
  computed: {
    formTitle (): string {
      if (this.bundleProductSku === ACRYLIC_KEYCHAIN_PRODUCT_SKU) {
        return this.$t('Acrylic Keychain Bulk Order Quote').toString();
      }

      return this.$t('Keychain Bulk Order Quote').toString();
    },
    getCurrentProduct (): Product | null {
      const product = this.$store.getters['product/getCurrentProduct'];

      if (product?.sku !== this.bundleProductSku) {
        return null;
      }

      return product;
    },
    artworkUploadUrl (): string {
      return config.images.fileuploaderUploadUrl;
    },
    getProductBySkuDictionary (): Record<string, Product> {
      return this.$store.getters['product/getProductBySkuDictionary'];
    }
  },
  beforeMount (): void {
    if (this.getCurrentProduct) {
      return;
    }

    void this.loadDataInBrowser();
  },
  serverPrefetch (): Promise<void> {
    const ssrContext = this.$ssrContext;

    if (ssrContext) ssrContext.output.cacheTags.add('product')

    return (this as any).loadData();
  },
  beforeRouteLeave (to, from, next) {
    this.$store.commit(`product/${PRODUCT_UNSET_CURRENT}`);
    this.isLeavePage = true;
    next();
  },
  methods: {
    isActiveVisit (requestedSku: string): boolean {
      return !this.isLeavePage && requestedSku === this.bundleProductSku;
    },
    async loadData (): Promise<void> {
      const requestedSku = this.bundleProductSku;

      this.isDataLoading = true;

      const [product] = await Promise.all([
        this.$store.dispatch('product/loadProduct',
          {
            parentSku: requestedSku,
            setCurrent: false
          }
        ),
        this.loadCustomerTypes()
      ]);

      if (!this.isActiveVisit(requestedSku)) {
        return;
      }

      await this.$store.dispatch('product/setCurrent', product);
      this.isDataLoading = false;
      catalogHooksExecutors.productPageVisited(product);
    },
    async loadDataInBrowser (): Promise<void> {
      const requestedSku = this.bundleProductSku;

      try {
        await this.loadData();
      } catch (error) {
        Logger.error(error, 'keychain-quote')();

        if (!this.isActiveVisit(requestedSku)) {
          return;
        }

        this.isDataLoading = false;
        this.$router.replace({ name: 'error' });
      }
    },
    async loadCustomerTypes (): Promise<void> {
      const request = this.$store.dispatch('budsies/fetchCustomerTypes');

      if (this.$isServer) {
        return request;
      }

      // The question is optional, so the form doesn't wait for its answers
      request.catch((error: Error) => Logger.error(error, 'keychain-quote')());
    }
  },
  watch: {
    bundleProductSku (newValue: string, oldValue?: string) {
      if (newValue !== oldValue) {
        this.isLeavePage = false;
        void this.loadDataInBrowser();
      }
    }
  },
  metaInfo () {
    return {
      title: htmlDecode(
        this.getCurrentProduct?.meta_title || this.getCurrentProduct?.name
      ),
      meta: this.getCurrentProduct?.meta_description
        ? [
          {
            vmid: 'description',
            name: 'description',
            content: htmlDecode(this.getCurrentProduct?.meta_description)
          }
        ]
        : []
    };
  }
};
</script>

<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";

#keychain-quote {
  box-sizing: border-box;
  padding: var(--spacer-lg) 1rem 0;

  .o-keychain-quote-order-form {
    max-width: 760px;
    margin: 0 auto;
  }

  @media (min-width: $tablet-min) {
    max-width: 1272px;
    width: 100%;
    margin: 0 auto;
  }
}
</style>
