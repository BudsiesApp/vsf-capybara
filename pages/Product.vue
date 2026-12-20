<template>
  <div id="product" :class="{ '-gift': isVoucher }">
    <template v-if="getCurrentProduct">
      <product-structured-data
        :product="getCurrentProduct"
      />

      <DesignABudsieGift
        v-if="isVoucher"
        :product="getCurrentProduct"
        :stock="stock"
        @ready="onStoryRendered(getCurrentProduct.sku)"
      />
      <template v-else>
        <OProductDetails
          :product="getCurrentProduct"
          :product-gallery="getProductGallery"
          :product-configuration="getCurrentProductConfiguration"
          :product-custom-options="getCurrentCustomOptions"
          :product-attributes="getCustomAttributes"
          :product-stock="stock"
        />

        <MProductDescriptionStory
          class="_product-full-description"
          :product-sku="getCurrentProduct.sku"
          :backup-product-sku="getCurrentProduct.parentSku"
          @story-rendered="onStoryRendered"
          :title="$t('Additional Details').toString()"
        />

        <div class="product__bottom">
          <lazy-hydrate when-idle>
            <MRelatedProducts
              :title-heading="$t('We found other products you might like')"
              type="upsell"
            />
          </lazy-hydrate>
          <lazy-hydrate when-idle>
            <MRelatedProducts
              :title-heading="$t('Similar Products')"
              type="related"
            />
          </lazy-hydrate>
        </div>
      </template>
    </template>
  </div>
</template>

<script>
import { VOUCHER_SKU } from 'theme/helpers/gift-voucher';
import { computed } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import { useStoryblokReadinessTracker } from 'src/modules/vsf-storyblok-module';
import { getProductDescriptionStoryFullSlug } from 'theme/components/molecules/helpers/get-product-description-story-full-slug';
import { mapGetters, mapState } from 'vuex';
import LazyHydrate from 'vue-lazy-hydration';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import { setServerRedirect, useRequestServices } from '@vue-storefront/core/request-services';
import { htmlDecode } from '@vue-storefront/core/filters';
import { ProductVisibility } from '@vue-storefront/core/modules/catalog/types/product-visibility.value';
import { onlineHelper, isServer } from '@vue-storefront/core/helpers';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';
import MRelatedProducts from 'theme/components/molecules/m-related-products';
import OProductDetails from 'theme/components/organisms/o-product-details';
import { filterChangedProduct } from '@vue-storefront/core/modules/catalog/events';
import { getMediaGallery } from '@vue-storefront/core/modules/catalog/helpers';
import { PRODUCT_UNSET_CURRENT } from '@vue-storefront/core/modules/catalog/store/product/mutation-types';

import { ProductStructuredData } from 'src/modules/budsies';
import { emitPageRenderedEvent, ProductEvent } from 'src/modules/shared';

import MProductDescriptionStory from 'theme/components/molecules/m-product-description-story.vue';

const getSkusFromRoute = (route) => {
  const childSku = route && route.params && route.params.childSku
    ? route.params.childSku
    : null;

  return {
    parentSku: route.params.parentSku,
    childSku
  };
}

export default {
  name: 'Product',
  setup () {
    const store = useStore();
    const trackingKey = computed(() => store.getters['product/getCurrentProduct']?.sku);
    const isVoucher = computed(() => trackingKey.value === VOUCHER_SKU);
    const storyDependencies = computed(() => {
      if (!trackingKey.value) return [];
      return [isVoucher.value ? VOUCHER_SKU : getProductDescriptionStoryFullSlug(trackingKey.value)];
    });
    const { onStoryRendered } = useStoryblokReadinessTracker(trackingKey, storyDependencies, emitPageRenderedEvent);

    return {
      isVoucher,
      onStoryRendered,
      requestServices: useRequestServices()
    };
  },
  components: {
    DesignABudsieGift: () => import('./DesignABudsieGift.vue'),
    LazyHydrate,
    MRelatedProducts,
    OProductDetails,
    MProductDescriptionStory,
    ProductStructuredData
  },
  provide () {
    return {
      configurableOptionCallback: this.configurableOptionCallback
    }
  },
  data () {
    return {
      stock: {
        isLoading: false,
        isLoaded: false,
        max: 0,
        manageQuantity: true,
        isInStock: false
      }
    };
  },
  computed: {
    ...mapState({
      isWebpSupported: state => state.ui.isWebpSupported
    }),
    ...mapGetters({
      getCurrentCategory: 'category-next/getCurrentCategory',
      getCurrentProduct: 'product/getCurrentProduct',
      getCurrentProductConfiguration: 'product/getCurrentProductConfiguration',
      getOriginalProduct: 'product/getOriginalProduct',
      attributesByCode: 'attribute/attributeListByCode',
      getCurrentCustomOptions: 'product/getCurrentCustomOptions',
      promotedOffers: 'promoted/getPromotedOffers'
    }),
    categoryName () {
      if (!this.getCurrentProduct ||
          !this.getCurrentProduct.category ||
          !this.getCurrentProduct.category.length
      ) {
        return;
      }

      return this.getCurrentProduct.category[0]
        ? this.getCurrentProduct.category[0].name
        : undefined;
    },
    isOnline () {
      return onlineHelper.isOnline;
    },
    getProductGallery () {
      const currentConfiguration = this.getCurrentProductConfiguration;

      if (!currentConfiguration || Object.keys(currentConfiguration).length === 0) {
        return this.$store.getters['product/getProductGallery'];
      }

      return this.getCurrentConfigurationProductGallery(currentConfiguration);
    },
    getCustomAttributes () {
      return Object.values(this.attributesByCode)
        .filter(a => {
          return (
            a.is_visible &&
            a.is_user_defined &&
            (parseInt(a.is_visible_on_front) ||
              a.is_visible_on_front === true) &&
            this.getCurrentProduct[a.attribute_code]
          );
        })
        .sort((a, b) => {
          return a.attribute_id > b.attribute_id;
        });
    },
    getProductBySkuDictionary () {
      return this.$store.getters['product/getProductBySkuDictionary'];
    }
  },
  watch: {
    isOnline: {
      handler (isOnline) {
        if (isOnline) {
          this.getQuantity();
        }
      }
    },
    async $route (val, oldVal) {
      if (val.path === oldVal.path) {
        return;
      }

      await this.setCurrentProduct();
      this.getQuantity();
    },
    getCurrentProduct (newValue, oldValue) {
      if (!newValue) {
        return;
      }

      if (newValue.sku === oldValue?.sku) {
        return;
      }

      EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, newValue);
    }
  },
  async asyncData ({ store, route, context }) {
    const { parentSku, childSku } = getSkusFromRoute(route);

    const product = await store.dispatch('product/loadProduct', {
      parentSku,
      childSku,
      setCurrent: false
    });

    if (!product || product.visibility === ProductVisibility.NOT_VISIBLE) {
      if (context) {
        // A missing product must not stay cached as a redirect once the product becomes available.
        context.output.cacheTags.add('no-cache');
        setServerRedirect(context, '/404');
        return;
      }
    }

    if (isServer) await store.dispatch('product/setCurrent', product)

    catalogHooksExecutors.productPageVisited(product);
  },
  async mounted () {
    await this.setCurrentProduct();

    if (!this.getCurrentProduct || this.getCurrentProduct.visibility === ProductVisibility.NOT_VISIBLE) {
      this.$router.replace({ path: '/404' });
      return;
    }

    this.getQuantity();
    EventBus.$emit(ProductEvent.PRODUCT_PAGE_SHOW, this.getCurrentProduct);
  },
  beforeRouteLeave (to, from, next) {
    this.$store.commit(`product/${PRODUCT_UNSET_CURRENT}`);
    next();
  },
  methods: {
    async configurableOptionCallback (variant) {
      const selectedConfiguration = Object.assign({ attribute_code: variant.type }, variant)
      await filterChangedProduct(selectedConfiguration, this.$store, this.$router)
      this.getQuantity();
    },
    getCurrentConfigurationProductGallery (currentConfiguration) {
      const idByCodeDictionary = {}

      const attributeCodes = this.getCurrentProduct.configurable_options.map((option) => option.attribute_code);
      attributeCodes.forEach((code) => {
        if (currentConfiguration[code] && currentConfiguration[code].id) {
          idByCodeDictionary[code] = currentConfiguration[code].id;
        }
      })

      const child = this.getCurrentProduct.configurable_children.find((item) => {
        return attributeCodes.every((code) => item[code].toString() === idByCodeDictionary[code]);
      })

      return getMediaGallery(child);
    },
    async getQuantity () {
      if (this.stock.isLoading) return; // stock info is already loading
      this.stock.isLoading = true;
      this.stock.isLoaded = false;

      try {
        const res = await this.$store.dispatch('stock/check', {
          product: this.getCurrentProduct,
          qty: this.getCurrentProduct.qty
        });
        this.stock.isLoaded = true;
        this.stock.manageQuantity = !!res.isManageStock;
        this.stock.max = res.isManageStock ? res.qty : null;
        this.stock.isInStock = res.isInStock;
      } finally {
        this.stock.isLoading = false;
      }
    },
    async setCurrentProduct () {
      const { parentSku, childSku } = getSkusFromRoute(this.$route);
      const sku = childSku || parentSku;

      if (this.getCurrentProduct?.sku === sku) {
        return;
      }

      const product = this.getProductBySkuDictionary[sku];
      await this.$store.dispatch('product/setCurrent', product);
    },
    getCanonicalUrl (product) {
      if (!product) {
        return;
      }

      const params = {
        parentSku: product.parentSku
      };
      let routeName = 'simple-product';

      if (product.parentSku !== product.sku) {
        params.childSku = product.sku;
        routeName = 'product';
      }

      const resolvedRoute = this.$router.resolve({
        name: routeName,
        params
      });

      return `https://${this.requestServices.host}${resolvedRoute.href}`;
    }
  },
  metaInfo () {
    const description = this.getCurrentProduct?.meta_description || this.getCurrentProduct?.short_description;
    const categoryName = this.categoryName ? ` - ${this.categoryName}` : '';
    const canonicalUrl = this.getCanonicalUrl(this.getCurrentProduct);

    const meta = [];

    const descriptionMeta = {
      vmid: 'description',
      name: 'description',
      content: htmlDecode(description)
    };

    if (descriptionMeta) {
      meta.push(descriptionMeta);
    }

    return {
      title: htmlDecode(
        `${this.getCurrentProduct?.meta_title || this.getCurrentProduct?.name}${categoryName}`
      ),
      meta,
      link: [
        {
          rel: 'canonical',
          href: canonicalUrl
        }
      ]
    };
  }
};
</script>

<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";

#product {
  box-sizing: border-box;
  padding-top: var(--spacer-base);

  &.-gift {
    max-width: none;
    padding-top: 0;
  }

  ._product-full-description {
    margin-top: var(--spacer-xl);
    padding: 0 var(--spacer-sm);

    ::v-deep {
      .a-custom-heading {
        margin-bottom: var(--spacer-sm);
      }
    }
  }

  @include for-desktop {
    max-width: 1272px;
    width: 100%;
    margin: 0 auto;
  }
}

.product__bottom {
  box-sizing: border-box;
  padding: 0 var(--spacer-sm);
  @include for-desktop {
    padding: 0;
    max-width: 1272px;
  }
}

::v-deep {
  .product__colors button {
    border: 1px solid var(--c-light);
  }
}

.banner {
  margin: var(--spacer-xl) 0;
  @include for-desktop {
    margin: var(--spacer-2xl) 0;
  }
}
</style>
