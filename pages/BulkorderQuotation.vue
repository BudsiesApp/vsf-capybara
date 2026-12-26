<template>
  <div id="bulkorder-quotation">
    <o-bulkorder-quotation-form
      :bulkorder-info="bulkorderInfo"
      :sample-product="sampleProduct"
      @quotes-loading-failed="onRequiredDataLoadingFailed"
      v-if="isDataLoaded && sampleProduct"
    />
  </div>
</template>

<script lang="ts">
import Vue from 'vue';

import { Logger } from '@vue-storefront/core/lib/logger';
import Product from '@vue-storefront/core/modules/catalog/types/Product';
import { PRODUCT_UNSET_CURRENT } from '@vue-storefront/core/modules/catalog/store/product/mutation-types';

import { BulkOrderInfo, BulkorderQuoteProductId } from 'src/modules/budsies';
import OBulkorderQuotationForm from 'theme/components/organisms/o-bulkorder-quotation-form.vue';

export default Vue.extend({
  name: 'BulkorderQuotation',
  components: {
    OBulkorderQuotationForm
  },
  props: {
    bulkorderId: {
      type: Number,
      required: true
    }
  },
  data () {
    return {
      isDataLoaded: false,
      isLeavePage: false,
      bulkorderInfoRequest: undefined as Promise<void> | undefined
    };
  },
  computed: {
    sampleProductSku (): string | undefined {
      if (!this.bulkorderInfo) {
        return undefined;
      }

      switch (this.bulkorderInfo.bulkorderProductId) {
        case BulkorderQuoteProductId.PLUSHIE:
          return 'CustomBulkSample_bundle';
        case BulkorderQuoteProductId.PILLOW:
          return 'pillowBulkSample_bundle';
        case BulkorderQuoteProductId.KEYCHAIN:
          return 'keychainBulkSample_bundle';
        case BulkorderQuoteProductId.PLUSH_KEYCHAIN:
          return 'keychainPlushBulkSample_bundle';
        case BulkorderQuoteProductId.ACRYLIC_KEYCHAIN:
          return 'keychainAcrylicBulkSample_bundle';
        default:
          return undefined;
      }
    },
    sampleProduct (): Product | undefined {
      const product = this.$store.getters['product/getCurrentProduct'];

      if (!product || product.sku !== this.sampleProductSku) {
        return undefined;
      }

      return product;
    },
    bulkorderInfo (): BulkOrderInfo | undefined {
      const info = this.$store.getters['budsies/getBulkorderInfo'];

      if (!info || info.id !== this.bulkorderId) {
        return undefined;
      }

      return info;
    }
  },
  async serverPrefetch () {
    await (this as any).loadData();
  },
  async beforeMount () {
    await this.loadDataInBrowser();
  },
  beforeRouteLeave (to, from, next) {
    this.$store.commit(`product/${PRODUCT_UNSET_CURRENT}`);
    this.isLeavePage = true;
    next();
  },
  methods: {
    isActiveVisit (bulkorderId: number): boolean {
      return !this.isLeavePage && bulkorderId === this.bulkorderId;
    },
    async loadBulkorderInfo (bulkorderId: number): Promise<void> {
      // The store keeps one order, so a late response for the previous order would replace the current one
      await this.bulkorderInfoRequest?.catch(() => {});

      if (this.bulkorderInfo || !this.isActiveVisit(bulkorderId)) {
        return;
      }

      this.bulkorderInfoRequest = this.$store.dispatch('budsies/loadBulkOrderInfo', bulkorderId);
      await this.bulkorderInfoRequest;
    },
    async loadData (): Promise<void> {
      if (this.sampleProduct) {
        this.isDataLoaded = true;
        return;
      }

      const bulkorderId = this.bulkorderId;

      this.isDataLoaded = false;
      await this.loadBulkorderInfo(bulkorderId);

      if (!this.isActiveVisit(bulkorderId)) {
        return;
      }

      const sku = this.sampleProductSku;
      const product = this.$store.getters['product/getProductBySkuDictionary'][sku] ||
        await this.$store.dispatch('product/loadProduct', {
          parentSku: sku,
          setCurrent: false
        });

      if (!this.isActiveVisit(bulkorderId)) {
        return;
      }

      if (!product) {
        throw new Error(`Sample product "${sku}" not found`);
      }

      await this.$store.dispatch('product/setCurrent', product);
      this.isDataLoaded = true;
    },
    async loadDataInBrowser (): Promise<void> {
      const bulkorderId = this.bulkorderId;

      try {
        await this.loadData();
      } catch (error) {
        Logger.error(error, 'bulkorder-quotation')();
        this.onRequiredDataLoadingFailed(bulkorderId);
      }
    },
    onRequiredDataLoadingFailed (bulkorderId: number): void {
      if (this.isActiveVisit(bulkorderId)) {
        this.$router.replace({ name: 'error' });
      }
    }
  },
  watch: {
    async bulkorderId (): Promise<void> {
      await this.loadDataInBrowser();
    }
  }
})
</script>

<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";

#bulkorder-quotation {
  box-sizing: border-box;
  padding: var(--spacer-lg) 1rem 0;

  @media (min-width: $tablet-min) {
    max-width: 1272px;
    width: 100%;
    margin: 0 auto;
  }
}
</style>
