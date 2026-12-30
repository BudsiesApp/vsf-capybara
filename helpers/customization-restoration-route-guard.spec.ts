import Vue, { defineComponent, h } from 'vue';
import VueRouter from 'vue-router';

import { customizationRestorationRouteGuard } from './customization-restoration-route-guard';

jest.mock('@vue-storefront/core/helpers', () => ({ isServer: false }));

Vue.use(VueRouter);

describe('customization restoration route guard', () => {
  let router: VueRouter;
  let app: Vue;
  let decisions: boolean[];

  const Page = { render: h => h('div') };
  const Form = defineComponent({
    data: () => ({ canUsePersistedCustomizationState: undefined }),
    watch: {
      canUsePersistedCustomizationState (value) { decisions.push(value); }
    },
    beforeRouteEnter: customizationRestorationRouteGuard,
    render: () => h('div')
  });

  function waitFor (action: () => void): Promise<void> {
    return new Promise(resolve => {
      const remove = router.afterEach(() => {
        (remove as any)();
        // \`next\` callbacks run on the tick after the navigation is confirmed
        void Vue.nextTick(() => Vue.nextTick(() => resolve()));
      });
      action();
    });
  }

  // the client app registers theme routes after the first navigation
  async function openApp (path: string): Promise<void> {
    window.history.replaceState({}, '', path);
    router = new VueRouter({ mode: 'history' });
    app = new Vue({ router, render: h => h('router-view') }).$mount();
    await waitFor(() => router.addRoutes([
      { path: '/', component: Page },
      { path: '/create/', component: Form }
    ]));
  }

  beforeEach(() => { decisions = []; });
  afterEach(() => { app.$destroy(); });

  it('allows restoration on a direct visit or reload', async () => {
    await openApp('/create/?product=dog');

    expect(decisions).toEqual([true]);
  });

  it('allows restoration on Back and Forward and starts fresh on a link', async () => {
    await openApp('/');
    await waitFor(() => router.push('/create/'));
    expect(decisions).toEqual([false]);

    await waitFor(() => router.back());
    await waitFor(() => router.forward());
    expect(decisions).toEqual([false, true]);

    await waitFor(() => router.push('/'));
    await waitFor(() => router.back());
    expect(decisions).toEqual([false, true, true]);

    await waitFor(() => router.back());
    await waitFor(() => router.push('/create/'));
    expect(decisions).toEqual([false, true, true, false]);
  });
});
