<template>
  <div id="category" :class="skinClass">
    <div class="page-header">
      <SfHeading
        :level="1"
        :title="getCurrentCategory.name"
        class="navbar__title"
      />
    </div>

    <div
      class="category__short-description"
      v-html="getCurrentCategory.description"
    />

    <div class="navbar section" v-if="false">
      <div class="navbar__aside desktop-only">
        <SfHeading
          :level="3"
          :title="$t('Categories')"
          class="navbar__title"
        />
      </div>
      <div class="navbar__main">
        <div class="navbar__filter">
          <SfButton
            class="sf-button--text navbar__filters-button"
            @click="isFilterSidebarOpen = true"
          >
            <SfIcon
              size="18px"
              class="navbar__filters-icon"
              color="#BEBFC4"
              icon="filter"
            />
            {{ $t('Filters') }}
          </SfButton>
          <template v-if="activeFiltersCount">
            ({{ activeFiltersCount }})
            <span> &nbsp;&mdash;&nbsp;</span>
            <button @click="clearAllFilters" class="sf-button sf-button--text navbar__filters-clear-all">
              {{ $t('Clear all') }}
            </button>
          </template>
        </div>
        <div class="navbar__sort">
          <span class="navbar__label desktop-only">{{ $t('Sort By') }}:</span>
          <SfSelect
            class="navbar__select sort-by"
            ref="SortBy"
            :selected="sortOrder"
            :should-lock-scroll-on-open="isMobile"
            @change="changeSortOder"
          >
            <SfSelectOption
              v-for="option in sortOptions"
              :key="option.id"
              :value="option.id"
              class="sort-by__option"
            >
              {{ option.label }}
            </SfSelectOption>
          </SfSelect>
          <SfButton
            class="sf-button--text navbar__filters-button sort-by__button mobile-only"
            @click="$refs.SortBy.toggle()"
          >
            {{ $t('Sort By') }}
            <ASortIcon />
          </SfButton>
        </div>
        <div class="navbar__counter">
          <span class="navbar__label desktop-only">
            {{ $t('Products found') }}:
          </span>
          <strong class="desktop-only">{{ getCategoryProductsTotal }}</strong>
          <span class="navbar__label mobile-only">
            {{ $t('{count} items', { count: getCategoryProductsTotal }) }}
          </span>
        </div>
      </div>
    </div>
    <div class="main section">
      <div class="sidebar desktop-only" v-if="false">
        <SfAccordion :show-chevron="false">
          <SfAccordionItem
            v-for="category in categories"
            :key="category.id"
            :header="category.name"
          >
            <SfList class="list">
              <SfListItem
                v-for="item in category.items"
                :key="item.id"
                class="list__item"
              >
                <router-link :to="item.link" :class="{'sf-menu-item--active': isCategoryActive(item)}">
                  <SfMenuItem :label="item.name" :count="item.count" />
                </router-link>
              </SfListItem>
            </SfList>
          </SfAccordionItem>
        </SfAccordion>
      </div>
      <div class="products">
        <SfHeading
          v-if="isCategoryEmpty"
          :title="$t('No products found!')"
          :subtitle="
            $t(
              'Please change Your search criteria and try again. If still not finding anything relevant, please visit the Home page and try out some of our bestsellers!'
            )
          "
        />
        <template v-else>
          <lazy-hydrate :trigger-hydration="!loading">
            <transition-group
              appear
              name="products__slide"
              tag="div"
              class="products__grid"
            >
              <o-product-card
                v-for="product in preparedProducts"
                :key="product.id"
                :product="product"
                link-tag="router-link"
                :wishlist-icon="false"
                class="products__product-card"
                :image-height="352"
                :image-width="352"
                @click.native.capture="() => onProductCardClick(product.sku)"
              />
            </transition-group>
          </lazy-hydrate>

          <div class="nextPageLoadingThreshold" ref="nextPageLoadingThreshold" />

          <div
            class="_product-loading-indicator"
            v-show="isInfinityScrollingEnabled"
          >
            <SfLoader
              :loading="isProductsLoading"
            />
          </div>

          <SfPagination
            v-if="totalPages > 1"
            class="products__pagination desktop-only"
            :current="currentPage"
            :total="totalPages"
            :visible="3"
          />
        </template>
      </div>
    </div>
    <SfSidebar
      :visible="isFilterSidebarOpen"
      :title="$t('Filters')"
      class="sidebar-filters"
      @close="isFilterSidebarOpen = false"
    >
      <div class="filters">
        <template v-for="(filters, filterType) in availableFilters">
          <SfHeading
            :level="4"
            :title="$t(filterType)"
            :key="filterType"
            class="filters__title sf-heading--left"
          />
          <template v-if="filterType === 'color_filter'">
            <div class="filters__colors" :key="filterType + 'filter'">
              <SfColor
                v-for="filter in filters"
                :key="filter.id"
                :color="filter.color"
                :selected="isFilterActive(filter)"
                class="filters__color"
                @click="changeFilter(filter)"
              />
            </div>
          </template>
          <template v-else>
            <SfFilter
              v-for="filter in filters"
              :key="filter.id"
              :label="filter.label"
              :count="filter.count"
              :color="filter.color"
              :selected="isFilterActive(filter)"
              class="filters__item"
              @change="changeFilter(filter)"
            />
          </template>
        </template>
      </div>
      <template #content-bottom>
        <div class="filters__buttons">
          <SfButton
            class="sf-button--full-width"
            @click="isFilterSidebarOpen = false"
          >
            {{ $t('Done') }}
          </SfButton>
          <SfButton
            class="sf-button--full-width filters__button-clear"
            @click="clearAllFilters"
          >
            {{ $t('Clear all') }}
          </SfButton>
        </div>
      </template>
    </SfSidebar>

    <div class="_description-story">
      <MCategoryDescriptionStory
        :category="getCurrentCategory"
        v-if="showCategoryDescription"
        @story-rendered="onStoryRendered"
      />
    </div>
  </div>
</template>

<script>
import LazyHydrate from 'vue-lazy-hydration';
import { mapGetters } from 'vuex';
import { computed, ref } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import { useStoryblokReadinessTracker } from 'src/modules/vsf-storyblok-module';
import castArray from 'lodash-es/castArray';
import isEqual from 'lodash-es/isEqual';
import config from 'config';
import { isServer } from '@vue-storefront/core/helpers';
import { Logger } from '@vue-storefront/core/lib/logger';
import i18n from '@vue-storefront/i18n';
import { htmlDecode } from '@vue-storefront/core/filters';
import { getSearchOptionsFromRouteParams } from '@vue-storefront/core/modules/catalog-next/helpers/categoryHelpers';
import { readCategorySelection } from '@vue-storefront/core/modules/catalog-next/helpers/category-query';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';
import { getTopLevelCategories, prepareCategoryMenuItem, prepareCategoryProduct } from 'theme/helpers';
import {
  SfLoader,
  SfIcon,
  SfList,
  SfColor,
  SfButton,
  SfSelect,
  SfFilter,
  SfSidebar,
  SfHeading,
  SfMenuItem,
  SfAccordion,
  SfPagination
} from '@storefront-ui/vue';
import queryString from 'query-string';

import store from '@vue-storefront/core/store'
import {
  mapMobileObserver,
  unMapMobileObserver
} from '@storefront-ui/vue/src/utilities/mobile-observer';
import { PRODUCT_LOCALIZED_PRICE_DICTIONARY } from '@vue-storefront/core/modules/catalog';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus'
import { useRequestServices } from '@vue-storefront/core/request-services';

import { emitPageRenderedEvent, NAVIGATION_ABORTED, ProductEvent } from 'src/modules/shared';
import { resolveUrlRewrite } from 'src/modules/url-rewrite';
import { buildUrlRewriteDestination } from 'src/modules/url-rewrite/helpers/build-url-rewrite-destination';

import getCurrentThemeClass from 'theme/helpers/get-current-theme-class';
import isObjectEmpty from 'theme/helpers/is-object-empty.function';
import { useInfinityScroll } from 'theme/helpers/use-infinity-scroll';
import { useCategoryProductsLoading } from 'theme/helpers/use-category-products-loading';

import ASortIcon from 'theme/components/atoms/a-sort-icon';
import { getCategoryDescriptionStoryFullSlug } from 'theme/components/molecules/helpers/get-category-description-story-full-slug';
import MCategoryDescriptionStory from 'theme/components/molecules/m-category-description-story.vue';
import OProductCard from 'theme/components/organisms/o-product-card';
import { GET_ACTIVE_CURRENCY } from 'src/modules/currency';

const THEME_PAGE_SIZE = 15;

const composeInitialPageState = async (store, route, forceLoad = false) => {
  const filters = getSearchOptionsFromRouteParams(route.params);
  const cachedCategory = store.getters['category-next/getCategoryFrom'](
    route.path.replace(/\/$/, '')
  );

  const currentCategory =
    cachedCategory && !forceLoad
      ? cachedCategory
      : await store.dispatch('category-next/loadCategory', { filters });
  if (!currentCategory) return false;
  await store.dispatch('category-next/loadCategoryProducts', {
    route,
    category: currentCategory,
    pageSize: THEME_PAGE_SIZE
  });

  catalogHooksExecutors.categoryPageVisited(currentCategory);
  return true;
};

const getPageFromRoute = (route) => {
  return route.query.page ? Number.parseInt(route.query.page, 10) : 1;
};

const resolveCategoryRoute = async (to) => {
  const filters = getSearchOptionsFromRouteParams(to.params);
  const category = store.getters['category-next/getCategoryFrom'](to.path.replace(/\/$/, '')) ||
    await store.dispatch('category-next/loadCategory', { filters });
  if (category) return { category };

  const { matched, route } = await resolveUrlRewrite(
    {
      dispatch: store.dispatch
    },
    {
      url: to.path,
      params: to.query
    }
  );
  if (!matched) return { route: { name: 'category-not-found' } };

  return {
    route: route && buildUrlRewriteDestination(route.params.targetPath, queryString.stringify(to.query)),
    rewritten: true
  };
}

// When SSR cannot show the category, the document keeps its URL but holds the error or category-not-found route.
const areProductsLoadedBySsr = (to) => {
  const ssrRoute = store.getters['url/getCurrentRoute'];
  return ssrRoute?.path === to.path &&
    store.getters['category-next/getCategorySearchProductsStats'].total !== undefined;
}

export default {
  name: 'CategoryPage',
  components: {
    ASortIcon,
    LazyHydrate,
    OProductCard,
    SfIcon,
    SfList,
    SfColor,
    SfButton,
    SfSelect,
    SfFilter,
    SfSidebar,
    SfHeading,
    SfMenuItem,
    SfAccordion,
    SfPagination,
    MCategoryDescriptionStory,
    SfLoader
  },
  setup () {
    const applicationStore = useStore();
    const category = computed(() => applicationStore.getters['category-next/getCurrentCategory']);
    const trackingKey = computed(() => category.value?.id === undefined ? undefined : String(category.value.id));
    const showCategoryDescription = computed(() => !isObjectEmpty(category.value) && !!category.value.url_path);
    const storyDependencies = computed(() => showCategoryDescription.value
      ? [getCategoryDescriptionStoryFullSlug(category.value.url_path)] : []);
    const { onStoryRendered } = useStoryblokReadinessTracker(trackingKey, storyDependencies, emitPageRenderedEvent);
    const requestServices = useRequestServices();
    const nextPageLoadingThreshold = ref(null);
    const {
      isProductsLoading,
      loadMoreProducts,
      runRecoverableProductsLoad
    } = useCategoryProductsLoading();

    const {
      isInfinityScrollingEnabled
    } = useInfinityScroll(
      loadMoreProducts,
      nextPageLoadingThreshold
    );

    return {
      showCategoryDescription,
      onStoryRendered,
      nextPageLoadingThreshold,
      requestServices,
      isInfinityScrollingEnabled,
      isProductsLoading,
      runRecoverableProductsLoad
    }
  },
  data () {
    return {
      loading: true,
      currentPage: 1,
      isFilterSidebarOpen: false,
      unsubscribeFromStoreAction: null,
      aggregations: null
    };
  },
  computed: {
    ...mapMobileObserver(),
    ...mapGetters({
      getCurrentSearchQuery: 'category-next/getCurrentSearchQuery',
      getCategoryProducts: 'category-next/getCategoryProducts',
      getCurrentCategory: 'category-next/getCurrentCategory',
      getCategoryProductsTotal: 'category-next/getCategoryProductsTotal',
      getAvailableFilters: 'category-next/getAvailableFilters',
      getCurrentFilters: 'category-next/getCurrentFilters',
      getSystemFilterNames: 'category-next/getSystemFilterNames',
      getCategories: 'category/getCategories',
      getCurrentPageProducts: 'category-next/getCurrentPageProducts'
    }),
    isLazyHydrateEnabled () {
      return config.ssr.lazyHydrateFor.includes('category-next.products');
    },
    isCategoryEmpty () {
      return this.getCategoryProductsTotal === 0;
    },
    categories () {
      return getTopLevelCategories(this.getCategories)
        .map(category => {
          const viewAllMenuItem = {
            ...category,
            name: i18n.t('View all'),
            position: 0
          };

          const subCategories = category.children_data
            ? category.children_data
              .map(subCategory => prepareCategoryMenuItem(
                this.getCategories.find(category => category.id === subCategory.id)
              ))
              .filter(Boolean)
            : [];

          return {
            ...prepareCategoryMenuItem(category),
            items: [prepareCategoryMenuItem(viewAllMenuItem)]
              .concat(subCategories)
              .sort((a, b) => a.position - b.position)
          };
        })
        .sort((a, b) => a.position - b.position);
    },
    products () {
      // lazy loading is disabled for desktop screen width (>= 1024px)
      // so products from store have to be filtered out because there could
      // be more than THEME_PAGE_SIZE of them - they could be fetched earlier
      // when lazy loading was enabled
      return this.isInfinityScrollingEnabled || this.currentPage === 1
        ? this.getCategoryProducts
          .filter((product, i) => {
            return this.isInfinityScrollingEnabled || i < THEME_PAGE_SIZE;
          })
        : this.getCurrentPageProducts;
    },
    selectedCurrency () {
      return this.$store.getters[GET_ACTIVE_CURRENCY];
    },
    preparedProducts () {
      const productPriceDictionary = this.$store.getters[PRODUCT_LOCALIZED_PRICE_DICTIONARY];

      return this.products.map(
        (product) => prepareCategoryProduct(
          product,
          productPriceDictionary,
          this.selectedCurrency
        )
      );
    },
    totalPages () {
      return Math.ceil(this.getCategoryProductsTotal / THEME_PAGE_SIZE);
    },
    sortOrder () {
      return (
        this.getCurrentSearchQuery.sort ||
        `${config.products.defaultSortBy.attribute}:${config.products.defaultSortBy.order}`
      );
    },
    sortOptions () {
      return Object.entries(config.products.sortByAttributes).map(attribute => {
        const [label, id] = attribute;
        return { id, label };
      });
    },
    sortLabel () {
      const selectedSortOrder = this.sortOptions.find(sortOption => sortOption.id === this.sortOrder) || {}
      return selectedSortOrder.label || ''
    },
    availableFilters () {
      return Object.entries(this.getAvailableFilters || {})
        .filter(([filterType, filters]) => {
          return (
            filters.length && !this.getSystemFilterNames.includes(filterType)
          );
        })
        .reduce((result, [filterType, filters]) => {
          result[`${filterType}_filter`] = filters.map(filter => ({
            ...filter,
            count: this.getFilterCount(filter) || '',
            color:
              filterType === 'color'
                ? (config.products.colorMappings &&
                    config.products.colorMappings[filter.label]) ||
                  filter.label
                : undefined
          }));
          return result;
        }, {});
    },
    activeFiltersCount () {
      let counter = 0
      Object.keys(this.getCurrentFilters).forEach(key => {
        counter += this.getCurrentFilters[key].length
      })
      return counter
    },
    isFilterActive () {
      return filter =>
        castArray(this.getCurrentFilters[filter.type]).find(
          variant => variant && variant.id === filter.id
        ) !== undefined;
    },
    skinClass () {
      return getCurrentThemeClass();
    }
  },
  watch: {
    getCurrentCategory (newValue, oldValue) {
      if (!newValue) {
        return;
      }

      if (newValue.id === oldValue?.id) {
        return;
      }

      EventBus.$emit(
        ProductEvent.PRODUCT_LIST_SHOW,
        {
          products: this.products,
          categoryName: newValue.name || '',
          categoryId: newValue.id || ''
        });
    }
  },
  async serverPrefetch () {
    await this.onCategoryChangedHandler(this.$route);
  },
  async beforeRouteUpdate (to, from, next) {
    if (to.params.slug === from.params.slug) {
      const isPageLoaded = await this.runRecoverableProductsLoad(
        () => isEqual(readCategorySelection(to.query), readCategorySelection(from.query))
          ? this.updatePage(to)
          : this.reloadProducts(to)
      );

      if (!isPageLoaded) {
        EventBus.$emit(NAVIGATION_ABORTED, to);
      }

      next(isPageLoaded ? undefined : false);
      return;
    }

    try {
      const resolution = await resolveCategoryRoute(to);
      if (resolution.route) return next(resolution.route);
      if (resolution.rewritten) return next();
      await this.onCategoryChangedHandler(to);
    } catch (error) {
      Logger.error(error, 'category-page')();
      return next({ name: 'error' });
    }

    next();
  },
  async beforeRouteEnter (to, from, next) {
    if (isServer) {
      try {
        const resolution = await resolveCategoryRoute(to);
        next(resolution.route);
      } catch (error) {
        Logger.error(error, 'category-page')();
        next({ name: 'error' });
      }
      return;
    }

    const page = getPageFromRoute(to);

    try {
      const resolution = await resolveCategoryRoute(to);
      if (resolution.route) return next(resolution.route);
      if (resolution.rewritten) return next();
    } catch (error) {
      Logger.error(error, 'category-page')();
      return next({ name: 'error' });
    }

    // SSR no need to invoke SW caching here
    if (!from.name && areProductsLoadedBySsr(to)) {
      next(async vm => {
        vm.loading = true;
        vm.currentPage = page;
        await vm.$store.dispatch('category-next/cacheProducts', { route: to }); // await here is because we must wait for the hydration
        vm.loading = false;
      });
    } else {
      // Pure CSR, with no initial category state
      try {
        await composeInitialPageState(store, to);

        if (page !== 1) {
          await store.dispatch('category-next/fetchPageProducts', { page, pageSize: THEME_PAGE_SIZE, route: to });
        }
      } catch (error) {
        Logger.error(error, 'category-page')();
        return next({ name: 'error' });
      }

      next(async vm => {
        vm.loading = true;
        vm.currentPage = page;
        vm.$store.dispatch('category-next/cacheProducts', { route: to });
        vm.loading = false;
      });
    }
  },
  mounted () {
    this.unsubscribeFromStoreAction = this.$store.subscribeAction(action => {
      if (action.type === 'category-next/loadAvailableFiltersFrom') {
        this.aggregations = action.payload.aggregations;
      }
    });
    EventBus.$on('product-after-list', this.initPagination);

    const category = this.getCurrentCategory;
    EventBus.$emit(
      ProductEvent.PRODUCT_LIST_SHOW,
      {
        products: this.products,
        categoryName: category.name || '',
        categoryId: category.id || ''
      }
    );
  },
  beforeDestroy () {
    unMapMobileObserver();
    this.$store.dispatch('category-next/resetCurrentCategoryData');
    this.unsubscribeFromStoreAction();
    EventBus.$off('product-after-list', this.initPagination);
  },
  methods: {
    async changePage (page = this.currentPage, route = this.$route) {
      await this.$store.dispatch('category-next/fetchPageProducts', { page, pageSize: THEME_PAGE_SIZE, route });
      this.currentPage = page;
    },
    initPagination () {
      this.currentPage = 1;
    },
    changeSortOder (sortOrder) {
      if (this.getCurrentSearchQuery.sort !== sortOrder) {
        this.$store.dispatch('category-next/switchSearchFilters', [
          { id: sortOrder, type: 'sort' }
        ]);
      }
    },
    changeFilter (filter) {
      this.$store.dispatch('category-next/switchSearchFilters', [filter]);
    },
    clearAllFilters () {
      this.$store.dispatch('category-next/resetSearchFilters');
    },
    getFilterCount (filter) {
      const aggregations = [
        `agg_range_${filter.type}`,
        `agg_terms_${filter.type}`,
        `agg_terms_${filter.type}_options`
      ];

      return aggregations
        .reduce((result, aggregation) => {
          const bucket =
            this.aggregations &&
            this.aggregations[aggregation] &&
            this.aggregations[aggregation].buckets.find(
              bucket => String(bucket.key) === String(filter.id)
            );

          return bucket ? result + bucket.doc_count : result;
        }, 0);
    },
    isCategoryActive (category) {
      if (!this.getCurrentCategory.path) {
        return false;
      }

      // The 'View all' sub-category (always at position 0) should be marked as active only if it exactly matches current category path,
      // but all other sub-categories will be marked as active when current category path belongs to them.
      return category.position === 0
        ? this.getCurrentCategory.path === category.path
        : this.getCurrentCategory.path.startsWith(category.path);
    },
    async onCategoryChangedHandler (categoryRoute) {
      if (await composeInitialPageState(store, categoryRoute)) {
        await this.updatePage(categoryRoute);
      }
    },
    async reloadProducts (route) {
      await this.$store.dispatch('category-next/loadCategoryProducts', {
        route,
        category: this.getCurrentCategory,
        pageSize: THEME_PAGE_SIZE
      });
      await this.updatePage(route);
    },
    async updatePage (route) {
      if (route.query.page) {
        await this.changePage(getPageFromRoute(route), route);
      } else {
        this.initPagination();
      }
    },
    onProductCardClick (sku) {
      const product = this.products.find((product) => sku === product.sku);
      const category = this.getCurrentCategory;

      EventBus.$emit(
        ProductEvent.PRODUCT_CARD_CLICK,
        {
          product,
          categoryName: category.name || '',
          categoryId: category.id || ''
        }
      );
    },
    getCanonicalUrl () {
      const {
        slug
      } = this.getCurrentCategory;

      const resolvedRoute = this.$router.resolve({ name: 'category', params: { slug } });

      return `https://${this.requestServices.host}${resolvedRoute.href}`;
    }
  },
  metaInfo () {
    const {
      meta_title,
      meta_description,
      name
    } = this.getCurrentCategory;
    const description = meta_description ? {
      vmid: 'description',
      name: 'description',
      content: htmlDecode(meta_description)
    } : undefined;

    const meta = []

    if (description) {
      meta.push(description);
    }

    return {
      title: htmlDecode(meta_title || name),
      meta,
      link: [
        {
          rel: 'canonical',
          href: this.getCanonicalUrl()
        }
      ]
    };
  }
};
</script>

<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/helpers/breakpoints";
@import "~@storefront-ui/shared/styles/components/atoms/SfHeading";

#category {
  box-sizing: border-box;
  padding-top: var(--spacer-base);

  @include for-desktop {
    max-width: 1272px;
    width: 100%;
    margin: 0 auto;
  }

  ._product-loading-indicator {
    display: flex;
    justify-content: center;
    margin-top: var(--spacer-base);

    .sf-loader {
      width: 2rem;
      height: 2rem;
    }
  }

  .category__short-description {
    margin: var(--spacer-sm) auto 0 auto;
    max-width: 60em;
    padding: 0 var(--spacer-xs);

    ::v-deep h1,
    ::v-deep h2,
    ::v-deep h3,
    ::v-deep h4,
    ::v-deep h5,
    ::v-deep h6 {
      //@extend .sf-heading;
      text-align: var(--heading-text-align, center);
      margin-top: var(--spacer-lg);
      @extend .sf-heading__title;
    }

    ::v-deep h2 {
      @extend .sf-heading__title--h2;
    }

    ::v-deep h3 {
      @extend .sf-heading__title--h3;
    }

    ::v-deep h4 {
      @extend .sf-heading__title--h4;
    }

    ::v-deep h5 {
      @extend .sf-heading__title--h5;
    }

    ::v-deep h6 {
      @extend .sf-heading__title--h6;
    }
  }

  &.-skin-waggables {
    .products {
      &__grid {
        display: flex;
        justify-content: center;
      }

      &__product-card {
        flex: 1 1;
        flex-basis: 100%;
        max-width: 100%;
      }

      @media (min-width: 426px) {
        &__product-card {
          max-width: 46%;
        }
      }

      @media (min-width: $tablet-min) {
        &__product-card {
          max-width: 31%;
        }
      }

      @include for-desktop {
        &__product-card {
          max-width: 23%;
        }
      }

      @media (min-width: $desktop-l-min) {
        &__product-card {
          max-width: 18%;
        }
      }
    }
  }
}
.main {
  &.section {
    padding: var(--spacer-xs);
    @include for-desktop {
      padding: 0;
    }
  }
}
.navbar {
  position: relative;
  display: flex;
  border: 1px solid var(--c-light);
  border-width: 0 0 1px 0;
  @include for-desktop {
    border-width: 1px 0 1px 0;
  }
  &.section {
    padding: var(--spacer-sm);
    @include for-desktop {
      padding: 0;
    }
  }
  &__aside {
    align-items: center;
    display: flex;
    flex: 0 0 15%;
    padding: var(--spacer-sm) var(--spacer-sm);
    border: 1px solid var(--c-light);
    border-width: 0 1px 0 0;
  }
  &__main {
    align-items: center;
    display: grid;
    flex: 1;
    grid-template-columns: 1fr minmax( auto, max-content) 1fr;
    grid-template-areas:'filter counter sort';
    @include for-desktop {
      grid-template-areas:'filter sort counter';
      grid-column-gap: var(--spacer-2xl);
      grid-template-columns: max-content max-content auto;
      padding: var(--spacer-xs) var(--spacer-xl);
    }
  }
  &__filters-button {
    display: flex;
    align-items: center;
    font-size: 1rem;
    grid-column: 1;
    justify-self: start;
    &:hover {
      .sf-icon {
        fill: var(--c-primary);
      }
    }
    @include for-mobile {
      --button-text-transform: uppercase;
      font-size: var(--font-xs);
      &.sort-by__button {
        order: 1;
      }
    }
  }
  &__filter {
    display: flex;
    grid-area: filter;
  }
  &__filters-icon {
    margin: 0 var(--spacer-sm) 0 0;
  }
  &__label {
    font-family: var(--font-family-secondary);
    font-weight: var(--font-normal);
    color: var(--c-text-muted);
    margin: 0 var(--spacer-2xs) 0 0;
    @include for-mobile {
      font-size: var(--font-xs);
    }
  }
  &__select {
    --select-padding: 0 var(--spacer-lg) 0 var(--spacer-2xs);
    --select-margin: 0;
    --select-selected-padding: 0 var(--spacer-xl) 0 0;
  }
  &__sort {
    display: flex;
    align-items: center;
    justify-self: end;
    grid-area: sort;
    @include for-desktop {
      justify-self: center;
    }
  }
  &__counter {
    font-family: var(--font-family-secondary);
    grid-column: 3;
    justify-self: end;
    grid-area: counter;
  }
  &__view {
    display: flex;
    align-items: center;
    margin: 0 var(--spacer-xl);
    @include for-desktop {
      margin: 0 0 0 var(--spacer-2xl);
    }
    &-icon {
      cursor: pointer;
    }
    &-label {
      margin: 0 var(--spacer-sm) 0 0;
      font: var(--font-medium) var(--font-xs) / 1.6 var(--font-family-secondary);
      text-decoration: underline;
    }
  }
}
.sort-by {
  --select-dropdown-z-index: 2;
  flex: unset;
  padding: 0;
  ::v-deep {
    .sf-select__dropdown {
      min-width: max-content;
    }
    .sf-select-option {
      cursor: pointer;
    }
  }
  // This is needed to hide SfSelect main element on mobile view.
  // This code can be removed when SfSelect supports better customization.
  @include for-mobile {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
    --select-dropdown-z-index: 2;
    ::v-deep .sf-select__cancel {
      margin: 16px;
      box-shadow: 4px 12px 24px rgba(119, 121, 122, 0.25);
      --button-width: calc(100% - 32px);
    }
  }
}
.main {
  display: flex;
}
.sidebar {
  flex: 0 0 15%;
  padding: var(--spacer-sm);
  border: 1px solid var(--c-light);
  border-width: 0 1px 0 0;

  ::v-deep .sf-accordion-item__header {
    text-align: left;
  }
}
.sidebar-filters {
  --sidebar-title-display: none;
  --sidebar-top-padding: 0;
  @include for-desktop {
    --sidebar-content-padding: 0 var(--spacer-xl);
    --sidebar-bottom-padding: 0 var(--spacer-xl);
  }
}
.list {
  --menu-item-font-size: var(--font-sm);
  &__item {
    &:not(:last-of-type) {
      --list-item-margin: 0 0 var(--spacer-sm) 0;
    }
  }
}

._description-story {
  padding: 0 var(--spacer-xs);
  max-width: 60em;
  margin: auto;
}

.products {
  box-sizing: border-box;
  flex: 1;
  margin: 0;
  max-width: 100%;
  &__grid,
  &__list {
    display: flex;
    flex-wrap: wrap;
  }
  &__grid {
    justify-content: space-between;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(46%, 1fr));
    row-gap: calc(var(--spacer-sm) + var(--spacer-xs));
    column-gap: calc(var(--spacer-sm) + var(--spacer-xs));
    padding: 0 calc(var(--spacer-sm) + var(--spacer-xs));
  }
  &__product-card {
    --product-card-max-width: none;
    flex: 1 1 50%;
    text-align: center;
    --price-justify-content: center;
  }
  &__product-card-horizontal {
    flex: 0 0 100%;
  }
  &__slide-enter {
    opacity: 0;
    transform: scale(0.5);
  }
  &__slide-enter-active {
    transition: all 0.2s ease;
    transition-delay: calc(0.1s * var(--index));
  }

  @media (min-width: $tablet-min) {
    &__grid {
      grid-template-columns: repeat(auto-fill, minmax(31%, 1fr));
    }

    &__product-card {
      flex: 1 1 33%;
    }
  }

  @include for-desktop {
    margin: var(--spacer-sm) 0 0 var(--spacer-sm);

    &__grid {
      grid-template-columns: repeat(auto-fill, minmax(23%, 1fr));
    }

    &__pagination {
      display: flex;
      justify-content: center;
      margin: var(--spacer-xl) 0 0 0;
    }
    &__product-card-horizontal {
      margin: var(--spacer-lg) 0;
    }
    &__product-card {
      flex: 1 1 25%;
    }
    &__list {
      margin: 0 0 0 var(--spacer-sm);
    }
  }

  @media (min-width: $desktop-l-min) {
    &__grid {
      grid-template-columns: repeat(auto-fill, minmax(18%, 1fr));
    }

    &__product-card {
      flex: 1 1 20%;
    }
  }
}
.filters {
  &__title {
    --heading-title-font-size: var(--font-xl);
    margin: var(--spacer-xl) 0 var(--spacer-base) 0;
    &:first-child {
      margin: calc(var(--spacer-xl) + var(--spacer-base)) 0 var(--spacer-xs) 0;
    }
  }
  &__color {
    margin: var(--spacer-xs) var(--spacer-xs) var(--spacer-xs) 0;
    border: 1px solid var(--c-light);
  }
  &__item {
    --filter-label-color: var(--c-secondary-variant);
    --filter-count-color: var(--c-secondary-variant);
    --checkbox-padding: 0 var(--spacer-sm) 0 var(--spacer-xl);
    padding: var(--spacer-sm) 0;
    border-bottom: 1px solid var(--c-light);
    &:last-child {
      border-bottom: 0;
    }
    @include for-desktop {
      --checkbox-padding: 0;
      margin: var(--spacer-sm) 0;
      border: 0;
      padding: 0;
    }
  }
  &__accordion-item {
    --accordion-item-content-padding: 0;
    position: relative;
    left: 50%;
    right: 50%;
    margin-left: -50vw;
    margin-right: -50vw;
    width: 100vw;
  }
  &__buttons {
    margin: var(--spacer-sm) 0;
  }
  &__button-clear {
    --button-background: var(--c-light);
    --button-color: var(--c-dark-variant);
    margin: var(--spacer-xs) 0 0 0;
  }
}
</style>
