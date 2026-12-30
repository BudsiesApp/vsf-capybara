import routes from './index';
import Vue from 'vue';
import VueRouter from 'vue-router';

it('uses each navigation query when following a cached rewrite target', async () => {
  Vue.use(VueRouter);
  const route = routes.find(item => item.name === 'url-rewrite');
  const targetPath = 'photo-pillows/create?customization=front_design.paw';
  const router = new VueRouter({
    mode: 'abstract',
    routes: [
      { ...route, path: '/rewrite/' },
      { path: '/photo-pillows/create/', component: { render: h => h('div') } }
    ]
  });
  for (const value of ['first', 'second']) {
    await router.push({
      name: 'url-rewrite',
      params: { targetPath },
      query: { customization: `back_design.${value}` }
    }).catch(error => {
      if (!VueRouter.isNavigationFailure(error, VueRouter.NavigationFailureType.redirected)) throw error;
    });
    expect(router.currentRoute.query.customization).toBe(`front_design.paw,back_design.${value}`);
  }
});
