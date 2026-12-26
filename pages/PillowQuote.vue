
<template>
  <div id="pillow-quote">
    <o-pillow-quote-order-form
      :artwork-upload-url="artworkUploadUrl"
      :product="getCurrentProduct"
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
import OPillowQuoteOrderForm from 'theme/components/organisms/OBulkorders/o-pillow-quote-order-form.vue';

const pillowQuoteProductSku = 'pillowBulkSample_bundle';

export default {
  name: 'PillowQuote',
  components: {
    ALoadingSpinner,
    OPillowQuoteOrderForm
  },
  data () {
    return {
      isDataLoading: false,
      isLeavePage: false
    };
  },
  computed: {
    getCurrentProduct (): Product | null {
      const product = this.$store.getters['product/getCurrentProduct'];

      if (product?.sku !== pillowQuoteProductSku) {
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
    async loadData (): Promise<void> {
      this.isDataLoading = true;

      const [product] = await Promise.all([
        this.$store.dispatch('product/loadProduct',
          {
            parentSku: pillowQuoteProductSku,
            setCurrent: false
          }
        ),
        this.loadCustomerTypes()
      ]);

      if (this.isLeavePage) {
        return;
      }

      await this.$store.dispatch('product/setCurrent', product);
      this.isDataLoading = false;
      catalogHooksExecutors.productPageVisited(product);
    },
    async loadDataInBrowser (): Promise<void> {
      try {
        await this.loadData();
      } catch (error) {
        Logger.error(error, 'pillow-quote')();

        if (this.isLeavePage) {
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
      request.catch((error: Error) => Logger.error(error, 'pillow-quote')());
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

  #pillow-quote {
    box-sizing: border-box;
    padding: var(--spacer-lg) 1rem 0;

    .o-pillow-quote-order-form {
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
