import Vue from 'vue';
import VueRouter from 'vue-router';
import { shallowMount } from '@vue/test-utils';
import { useStore } from '@vue-storefront/core/application-services';
import { emitPageRenderedEvent } from 'src/modules/shared';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';
import store from '@vue-storefront/core/store';
import { resolveUrlRewrite } from 'src/modules/url-rewrite';
import { serverHarness } from '@vue-storefront/core/scripts/utils/test/unit/fixtures/output-cache';
import { catalogHooksExecutors } from '@vue-storefront/core/modules/catalog-next/hooks';
import { beforeEachGuard } from '@vue-storefront/core/modules/url/router/beforeEach';
import { CategoryService } from '@vue-storefront/core/data-resolver/CategoryService';
import { quickSearchByQuery } from '@vue-storefront/core/lib/search';
import { useCategoryProductsLoading } from 'theme/helpers/use-category-products-loading';

import Page from './Category.vue';
import ErrorPage from './Error.vue';

jest.mock('@vue-storefront/core/application-services', () => ({
  useStore: jest.fn(),
  useI18n: () => ({ t: (value: string) => value })
}));
jest.mock('@vue-storefront/core/request-services', () => ({
  useRequestServices: () => ({ host: 'test' })
}));
jest.mock('src/modules/vsf-storyblok-module', () =>
  require('src/modules/vsf-storyblok-module/composables/use-storyblok-readiness-tracker')
);
jest.mock('src/modules/shared', () => ({
  emitPageRenderedEvent: jest.fn(),
  NAVIGATION_ABORTED: 'navigation-aborted',
  ProductEvent: {}
}));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({
  __esModule: true,
  default: { $on: jest.fn(), $off: jest.fn(), $emit: jest.fn() }
}));
jest.mock('@vue-storefront/core/filters', () => ({ htmlDecode: value => value }));
jest.mock('@vue-storefront/core/helpers', () => ({
  isServer: false,
  routerHelper: { popStateDetected: false },
  onlineHelper: { isOnline: true }
}));
jest.mock('@vue-storefront/core/lib/multistore', () => ({ localizedRoute: value => value }));
jest.mock('@storefront-ui/vue', () => ({
  SfLoader: {},
  SfIcon: {},
  SfList: {},
  SfColor: {},
  SfButton: {},
  SfSelect: {},
  SfFilter: {},
  SfSidebar: {},
  SfHeading: {},
  SfMenuItem: {},
  SfAccordion: {},
  SfPagination: {}
}));
async function flushRenderQueue (): Promise<void> {
  for (let turn = 0; turn < 5; turn++) {
    await Vue.nextTick();
  }
}
jest.mock('@vue-storefront/i18n', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/modules/catalog-next/helpers/categoryHelpers', () => ({
  __esModule: true,
  default: {},
  getSearchOptionsFromRouteParams: jest.fn(() => ({}))
}));
jest.mock('@vue-storefront/core/modules/catalog-next/hooks', () => ({
  __esModule: true,
  default: {},
  catalogHooksExecutors: { categoryPageVisited: jest.fn() }
}));
jest.mock('theme/helpers', () => ({
  __esModule: true,
  default: {},
  getTopLevelCategories: jest.fn(() => ({})),
  prepareCategoryMenuItem: jest.fn(() => ({})),
  prepareCategoryProduct: jest.fn(() => ({}))
}));
jest.mock('query-string', () => ({ __esModule: true, default: jest.requireActual('query-string') }));
jest.mock('@vue-storefront/core/store', () => ({ __esModule: true, default: {} }));
jest.mock('@vue-storefront/core/lib/search', () => ({ quickSearchByQuery: jest.fn() }));
jest.mock('@vue-storefront/core/app', () => ({}));
jest.mock('@storefront-ui/vue/src/utilities/mobile-observer', () => ({
  __esModule: true,
  default: {},
  mapMobileObserver: jest.fn(() => ({})),
  unMapMobileObserver: jest.fn(() => ({}))
}));
jest.mock('@vue-storefront/core/modules/catalog', () => ({
  __esModule: true,
  default: {},
  PRODUCT_LOCALIZED_PRICE_DICTIONARY: jest.fn(() => ({}))
}));
jest.mock('src/modules/url-rewrite', () => ({
  __esModule: true,
  default: {},
  resolveUrlRewrite: jest.fn()
}));
jest.mock('src/modules/url-rewrite/helpers/build-url-rewrite-destination', () => ({
  buildUrlRewriteDestination: (target, query) => `/${target.replace(/^\/+|\/+$/g, '')}/${query ? `?${query}` : ''}`
}));
jest.mock('theme/helpers/get-current-theme-class', () => ({ __esModule: true, default: () => '' }));
jest.mock('theme/helpers/use-infinity-scroll', () => ({
  __esModule: true,
  default: {},
  useInfinityScroll: jest.fn(() => ({}))
}));
jest.mock('theme/components/atoms/a-sort-icon', () => ({ __esModule: true, default: {} }));
jest.mock('theme/components/molecules/m-error', () => ({ __esModule: true, default: {} }));
jest.mock('theme/components/molecules/m-category-description-story.vue', () => ({
  __esModule: true,
  default: {}
}));
jest.mock('theme/components/organisms/o-product-card', () => ({ __esModule: true, default: {} }));
jest.mock('src/modules/currency', () => ({
  __esModule: true,
  default: {},
  GET_ACTIVE_CURRENCY: jest.fn(() => ({}))
}));

it('forwards a category rewrite query when entering from another page', async () => {
  (store as any).getters = { 'category-next/getCategoryFrom': () => null };
  (store as any).dispatch = jest.fn();
  (resolveUrlRewrite as jest.Mock).mockResolvedValue({ matched: true, route: { params: { targetPath: 'c/photo-pillows-designs' } } });
  const next = jest.fn();
  await (Page as any).beforeRouteEnter(
    { path: '/c/custom-photo-pillows-80/', params: { slug: 'alias' }, query: { note: 'review' } },
    { name: 'other' },
    next
  );
  expect(next).toHaveBeenCalledWith('/c/photo-pillows-designs/?note=review');
});

it('keeps the current category while following an alias back to it', async () => {
  (store as any).getters = { 'category-next/getCategoryFrom': () => null };
  (store as any).dispatch = jest.fn();
  (resolveUrlRewrite as jest.Mock).mockResolvedValue({ matched: true, route: { params: { targetPath: 'c/photo-pillows-designs' } } });
  const from = { path: '/c/photo-pillows-designs/', params: { slug: 'original' }, query: {} };
  const to = { path: '/c/custom-photo-pillows-80/', params: { slug: 'alias' }, query: { note: 'review' } };
  const onCategoryChangedHandler = jest.fn();
  const next = jest.fn();
  await (Page as any).beforeRouteUpdate.call({ onCategoryChangedHandler }, to, from, next);
  expect(onCategoryChangedHandler).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith('/c/photo-pillows-designs/?note=review');
});

it('uses the category record and normalized description while products are still loading, including missing/failed reports', async () => {
  const category = Vue.observable({ value: { id: 1, url_path: 'a/b/c' } as any });
  const store = {
    getters: {
      get 'category-next/getCurrentCategory'() {
        return category.value;
      }
    }
  };

  (useStore as jest.Mock).mockReturnValue(store);
  (emitPageRenderedEvent as jest.Mock).mockClear();

  const wrapper = shallowMount(
    { ...Page, mounted: undefined, beforeDestroy: undefined, watch: {} } as any,
    {
      mocks: { $store: store, $t: value => value, $route: { query: {}, params: {} } },
      computed: {
        products: () => [],
        getCategoryProductsTotal: () => 0,
        isCategoryEmpty: () => true,
        filters: () => [],
        category: () => category.value,
        breadcrumbs: () => [],
        subcategories: () => [],
        activeFiltersCount: () => 0
      }
    }
  );

  (wrapper.vm as any).isProductsLoading = true;
  await flushRenderQueue();

  expect(emitPageRenderedEvent).not.toHaveBeenCalled();

  await flushRenderQueue();

  const description = () => wrapper.findComponent({ name: 'MCategoryDescriptionStory' });

  description().vm.$emit('story-rendered', ['category-descriptions/a_b_c']);
  await flushRenderQueue();

  expect(emitPageRenderedEvent).not.toHaveBeenCalled();

  description().vm.$emit('story-rendered', ['category-descriptions/a_b/c']);
  await flushRenderQueue();

  expect(emitPageRenderedEvent).toHaveBeenCalledTimes(1);
  expect((wrapper.vm as any).loading).toBe(true);
  expect((wrapper.vm as any).isProductsLoading).toBe(true);

  description().vm.$emit('story-rendered', ['category-descriptions/a_b/c']);
  await flushRenderQueue();

  expect(emitPageRenderedEvent).toHaveBeenCalledTimes(1);

  for (const id of [2, 3]) {
    category.value = { id, url_path: `category/${id}` };
    await flushRenderQueue();
    await flushRenderQueue();
    // Missing and failed stories both report completion through this same event.

    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(id - 1);

    description().vm.$emit('story-rendered', [`category-descriptions/category_${id}`]);
    await flushRenderQueue();

    expect(emitPageRenderedEvent).toHaveBeenCalledTimes(id);
  }
  category.value = { id: 4 };
  await flushRenderQueue();

  expect(description().exists()).toBe(false);
  expect(emitPageRenderedEvent).toHaveBeenCalledTimes(4);

  wrapper.destroy();
});

describe('missing category navigation', () => {
  const route = { path: '/c/missing/', params: { slug: 'missing' }, query: { page: '2' } };
  const from = { name: 'home', path: '/' };
  let dispatch: jest.Mock;

  beforeEach(() => {
    dispatch = jest.fn().mockResolvedValue(null);
    (quickSearchByQuery as jest.Mock).mockClear();
    (catalogHooksExecutors.categoryPageVisited as jest.Mock).mockClear();
    Object.assign(store, { getters: { 'category-next/getCategoryFrom': () => null }, dispatch });
    (resolveUrlRewrite as jest.Mock).mockReset().mockResolvedValue({ matched: false });
  });

  it('selects page-not-found once without loading products for browser entry and hydration', async () => {
    for (const origin of [from, { name: undefined }]) {
      const next = jest.fn();
      await (Page as any).beforeRouteEnter(route, origin, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith({ name: 'category-not-found' });
    }
    expect(dispatch.mock.calls.map(call => call[0])).toEqual([
      'category-next/loadCategory',
      'category-next/loadCategory'
    ]);
    expect((resolveUrlRewrite as jest.Mock).mock.calls.map(call => call[1])).toEqual([
      { url: route.path, params: route.query },
      { url: route.path, params: route.query }
    ]);
    expect(catalogHooksExecutors.categoryPageVisited).not.toHaveBeenCalled();
  });

  it('preserves rewrites and routes lookup failures to the error page', async () => {
    const rewriteRoute = { name: 'rewrite', params: { targetPath: 'target' } };
    (resolveUrlRewrite as jest.Mock).mockResolvedValue({ matched: true, route: rewriteRoute });
    const next = jest.fn();
    await (Page as any).beforeRouteEnter(route, from, next);
    expect(next).toHaveBeenCalledWith('/target/?page=2');
    expect(next).toHaveBeenCalledTimes(1);

    (resolveUrlRewrite as jest.Mock).mockRejectedValue(new Error('lookup failed'));
    next.mockClear();
    await (Page as any).beforeRouteEnter(route, from, next);
    expect(next).toHaveBeenCalledWith({ name: 'error' });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('does not load products when switching to a missing category', async () => {
    const next = jest.fn();
    const vm = { onCategoryChangedHandler: jest.fn() };
    await (Page as any).beforeRouteUpdate.call(vm, route, { ...from, params: { slug: 'present' } }, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith({ name: 'category-not-found' });
    expect(vm.onCategoryChangedHandler).not.toHaveBeenCalled();
  });

  it('finishes actual router navigation without re-entering the missing category', async () => {
    Vue.use(VueRouter);
    const router = new VueRouter({ mode: 'abstract', routes: [
      { path: '/c/:slug/', name: 'category', component: Page as any },
      { path: '/category-not-found/', name: 'category-not-found', component: ErrorPage as any },
      { path: '*', name: 'page-not-found', component: ErrorPage as any }
    ] });
    dispatch.mockImplementation(async action => {
      if (action === 'url/mapUrl') throw new Error('unexpected URL mapping');
      return null;
    });
    const mappings = jest.fn(beforeEachGuard);
    router.beforeEach(mappings);
    const completed = new Promise<void>(resolve => router.afterEach(() => resolve()));
    router.push(route.path).catch(() => {});
    await completed;
    expect(router.currentRoute.name).toBe('category-not-found');
    expect(dispatch.mock.calls.filter(call => call[0] === 'category-next/loadCategory')).toHaveLength(1);
    expect(dispatch.mock.calls.map(call => call[0])).toEqual(['category-next/loadCategory']);
    expect(resolveUrlRewrite).toHaveBeenCalledTimes(1);
    expect(mappings).toHaveBeenCalledTimes(2);
  });

  it('loads and renders an existing empty category from a cold lookup', async () => {
    const category = { id: 42, name: 'Empty category', product_count: 0 };
    let loadedCategory = null;
    (store as any).getters['category-next/getCategoryFrom'] = () => loadedCategory;
    (store as any).getters['category-next/getCurrentCategory'] = category;
    (quickSearchByQuery as jest.Mock).mockImplementation(async ({ query }) => ({
      items: query.getAppliedFilters().some(filter => filter.attribute === 'product_count') ? [] : [category]
    }));
    dispatch.mockImplementation(async (action, payload) => {
      if (action === 'category-next/loadCategory') {
        [loadedCategory] = await CategoryService.getCategories(payload);
        return loadedCategory || null;
      }
      return { items: [], total: 0 };
    });
    const next = jest.fn();
    await (Page as any).beforeRouteEnter({ ...route, query: {} }, from, next);
    expect(dispatch).toHaveBeenCalledWith('category-next/loadCategory', { filters: {} });
    expect(quickSearchByQuery).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith('category-next/loadCategoryProducts', expect.objectContaining({ category }));
    expect(resolveUrlRewrite).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toEqual(expect.any(Function));

    (useStore as jest.Mock).mockReturnValue(store);
    const wrapper = shallowMount({ ...Page, mounted: undefined, beforeDestroy: undefined, watch: {} } as any, {
      mocks: { $store: store, $t: value => value, $route: { query: {}, params: {} } },
      computed: {
        getCurrentCategory: () => category,
        products: () => [],
        getCategoryProductsTotal: () => 0,
        filters: () => [],
        breadcrumbs: () => [],
        subcategories: () => [],
        activeFiltersCount: () => 0
      }
    });
    expect(wrapper.findAll('sfheading-stub').wrappers.some(heading => heading.attributes('title') === 'No products found!')).toBe(true);
    wrapper.destroy();
  });

  it('resolves SSR misses before selecting a page, but does not replace a recorded rewrite with 404', async () => {
    const helpers = require('@vue-storefront/core/helpers');
    helpers.isServer = true;
    try {
      const next = jest.fn();
      await (Page as any).beforeRouteEnter(route, { name: undefined }, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith({ name: 'category-not-found' });

      (resolveUrlRewrite as jest.Mock).mockResolvedValue({ matched: true });
      next.mockClear();
      await (Page as any).beforeRouteEnter(route, { name: undefined }, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith(undefined);

      dispatch.mockRejectedValue(new Error('backend failure'));
      next.mockClear();
      await (Page as any).beforeRouteEnter(route, { name: undefined }, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith({ name: 'error' });
    } finally {
      helpers.isServer = false;
    }
  });

  it('does not cache a missing SSR response, allowing a newly indexed category to load', async () => {
    const helpers = require('@vue-storefront/core/helpers');
    helpers.isServer = true;
    let indexed = false;
    const harness = serverHarness(async context => {
      (store as any).getters['category-next/getCategoryFrom'] = () => indexed ? { id: 42 } : null;
      let destination;
      await (Page as any).beforeRouteEnter(route, { name: undefined }, value => { destination = value; });
      if (destination) {
        await (ErrorPage as any).asyncData({ route: destination, context });
        return "We can't find the page";
      }
      return 'Category';
    });
    try {
      const missing = await harness.visit(route.path);
      expect(missing.statusCode).toBe(404);
      expect(missing.body).toContain("We can't find the page");
      expect(missing.get('location')).toBeUndefined();
      expect(missing.get('x-vs-cache-tags')).toContain('no-cache');
      expect(harness.cache.set).not.toHaveBeenCalled();

      indexed = true;
      const found = await harness.visit(route.path);
      expect(found.statusCode).toBe(200);
      expect(found.body).toContain('Category');
    } finally {
      helpers.isServer = false;
    }
  });
});

describe('existing category loading', () => {
  const category = { id: 7, slug: 'present' };
  const route = { name: 'category', path: '/c/present/', params: { slug: 'present' }, query: {} };
  const secondPage = { ...route, fullPath: '/c/present/?page=2', query: { page: '2' } };
  const from = { name: 'home', path: '/', params: {}, query: {} };
  let dispatch: jest.Mock;
  let getters: Record<string, any>;

  const createPageVm = (overrides = {}) => {
    const vm: any = {
      currentPage: 1,
      $route: route,
      $store: store,
      runRecoverableProductsLoad: useCategoryProductsLoading().runRecoverableProductsLoad,
      ...overrides
    };
    for (const [name, method] of Object.entries((Page as any).methods)) {
      vm[name] = (method as Function).bind(vm);
    }
    return vm;
  };
  const dispatchedActions = () => dispatch.mock.calls.map(call => call[0]);

  beforeEach(() => {
    dispatch = jest.fn().mockResolvedValue(undefined);
    getters = {
      'category-next/getCategoryFrom': () => category,
      'category-next/getCategorySearchProductsStats': {},
      'url/getCurrentRoute': {}
    };
    Object.assign(store, { getters, dispatch });
    (useStore as jest.Mock).mockReturnValue(store);
    (catalogHooksExecutors.categoryPageVisited as jest.Mock).mockClear();
  });

  describe('when the products fail to load', () => {
    beforeEach(() => {
      dispatch.mockImplementation(async action => {
        if (action === 'category-next/loadCategoryProducts') throw new Error('search failed');
      });
    });

    it('sends browser entry to the error route without visiting the category', async () => {
      const next = jest.fn();
      await (Page as any).beforeRouteEnter(route, from, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith({ name: 'error' });
      expect(catalogHooksExecutors.categoryPageVisited).not.toHaveBeenCalled();
    });

    it('sends a failed initial page 2 to the error route', async () => {
      dispatch.mockImplementation(async action => {
        if (action === 'category-next/fetchPageProducts') throw new Error('search failed');
      });
      const next = jest.fn();
      await (Page as any).beforeRouteEnter(secondPage, from, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith({ name: 'error' });
    });

    it('sends a category switch to the error route without visiting the category', async () => {
      const next = jest.fn();
      const vm = createPageVm({ $route: { ...route, path: '/c/other/', params: { slug: 'other' } } });
      await (Page as any).beforeRouteUpdate.call(vm, route, vm.$route, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith({ name: 'error' });
      expect(catalogHooksExecutors.categoryPageVisited).not.toHaveBeenCalled();
    });

    it('rejects the SSR prefetch', async () => {
      await expect((Page as any).serverPrefetch.call(createPageVm())).rejects.toThrow('search failed');
      expect(catalogHooksExecutors.categoryPageVisited).not.toHaveBeenCalled();
    });
  });

  describe('hydration', () => {
    const ssrRoutesWithoutProducts = [
      { name: 'error', path: '/error/' },
      { name: 'category-not-found', path: '/category-not-found/' },
      undefined
    ];

    it.each(ssrRoutesWithoutProducts)('loads the products in the browser when SSR rendered %p', async ssrRoute => {
      getters['url/getCurrentRoute'] = ssrRoute;
      for (const to of [route, secondPage]) {
        dispatch.mockClear();
        const next = jest.fn();
        await (Page as any).beforeRouteEnter(to, { name: undefined }, next);
        expect(next).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledWith(expect.any(Function));
        expect(dispatch).toHaveBeenCalledWith('category-next/loadCategoryProducts', expect.objectContaining({ route: to, category }));
        const pageLoads = dispatch.mock.calls.filter(call => call[0] === 'category-next/fetchPageProducts');
        expect(pageLoads).toEqual(to === secondPage
          ? [['category-next/fetchPageProducts', expect.objectContaining({ page: 2, route: to })]]
          : []);
      }
    });

    it('keeps the products of an empty category rendered by SSR without searching again', async () => {
      getters['url/getCurrentRoute'] = { name: 'category', path: route.path };
      getters['category-next/getCategorySearchProductsStats'] = { total: 0 };
      const next = jest.fn();
      await (Page as any).beforeRouteEnter(route, { name: undefined }, next);
      expect(next).toHaveBeenCalledTimes(1);
      await next.mock.calls[0][0](createPageVm());
      expect(dispatchedActions()).toEqual(['category-next/cacheProducts']);
    });
  });

  it('loads page 2 of the category it switches to', async () => {
    let finishPageLoad: () => void = () => {};
    dispatch.mockImplementation(action => action === 'category-next/fetchPageProducts'
      ? new Promise<void>(resolve => { finishPageLoad = resolve; })
      : Promise.resolve());
    const previous = { ...route, path: '/c/other/', params: { slug: 'other' } };
    const vm = createPageVm({ $route: previous });
    const next = jest.fn();
    const navigation = (Page as any).beforeRouteUpdate.call(vm, secondPage, previous, next);
    await flushRenderQueue();

    expect(dispatch).toHaveBeenCalledWith('category-next/fetchPageProducts', expect.objectContaining({ page: 2, route: secondPage }));
    expect(vm.currentPage).toBe(1);
    finishPageLoad();
    await navigation;
    expect(vm.currentPage).toBe(2);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it('announces the aborted navigation when paging the shown category fails, but not a successful retry', async () => {
    dispatch.mockImplementation(async action => {
      if (action === 'category-next/fetchPageProducts') throw new Error('search failed');
    });
    (EventBus.$emit as jest.Mock).mockClear();
    const vm = createPageVm();
    const next = jest.fn();
    await (Page as any).beforeRouteUpdate.call(vm, secondPage, route, next);

    expect(dispatchedActions().filter(action => action === 'notification/spawnNotification')).toHaveLength(1);
    expect((EventBus.$emit as jest.Mock).mock.calls).toEqual([['navigation-aborted', secondPage]]);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(false);
    expect(vm.currentPage).toBe(1);

    dispatch.mockResolvedValue(undefined);
    (EventBus.$emit as jest.Mock).mockClear();
    next.mockClear();
    await (Page as any).beforeRouteUpdate.call(vm, secondPage, route, next);
    expect(EventBus.$emit).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(undefined);
    expect(vm.currentPage).toBe(2);
  });

  describe('another selection in the shown category', () => {
    const filtered = { ...route, query: { filters: 'color.12', sort: 'final_price' } };
    const open = async (to, from) => {
      const vm = createPageVm({ $route: from, currentPage: 3, getCurrentCategory: category });
      const next = jest.fn();
      await (Page as any).beforeRouteUpdate.call(vm, to, from, next);
      return { vm, next };
    };

    it.each([
      ['a filter', { filters: 'size.34', sort: 'final_price' }],
      ['the order', { filters: 'color.12' }],
      ['a legacy filter', { filters: 'color.12', size: '34', sort: 'final_price' }]
    ])('reloads the products and shows the first page after changing %s', async (_name, query) => {
      const to = { ...route, query };
      const { vm, next } = await open(to, filtered);
      expect(dispatch.mock.calls).toEqual([
        ['category-next/loadCategoryProducts', { route: to, category, pageSize: 15 }]
      ]);
      expect(vm.currentPage).toBe(1);
      expect(next.mock.calls).toEqual([[undefined]]);
    });

    it('loads the requested page of the new selection once', async () => {
      const to = { ...route, query: { filters: 'size.34', page: '2' } };
      const { vm } = await open(to, filtered);
      expect(dispatchedActions()).toEqual(['category-next/loadCategoryProducts', 'category-next/fetchPageProducts']);
      expect(vm.currentPage).toBe(2);
    });

    it.each([
      ['the page', { page: '2' }, ['category-next/fetchPageProducts']],
      ['tracking', { utm_source: 'example' }, []],
      ['the filter format', { filters: undefined, color: '12' }, []]
    ])('keeps the loaded products after changing only %s', async (_name, query, actions) => {
      await open({ ...route, query: { ...filtered.query, ...query } }, filtered);
      expect(dispatchedActions()).toEqual(actions);
    });

    it('stays on the shown products when the new search fails', async () => {
      dispatch.mockImplementation(async action => {
        if (action === 'category-next/loadCategoryProducts') throw new Error('search failed');
      });
      const { vm, next } = await open(route, filtered);
      expect(dispatchedActions()).toEqual(['category-next/loadCategoryProducts', 'notification/spawnNotification']);
      expect(vm.currentPage).toBe(3);
      expect(next.mock.calls).toEqual([[false]]);
    });
  });
});
