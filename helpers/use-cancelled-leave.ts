import { useRouter } from '@vue-storefront/core/application-services';
import { onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { Route } from 'vue-router';

/**
 * Going back to a page before the next one loads cancels the navigation without any router hook,
 * so a page which tore itself down in `beforeRouteLeave` has to notice the return itself.
 * The leave guard must assign `from` to `leftRoute`.
 */
export function useCancelledLeave (onCancel: () => void) {
  const router = useRouter();
  const leftRoute = shallowRef<Route>();

  function onHistoryNavigation (): void {
    const route = leftRoute.value;

    if (router.currentRoute !== route || window.location.pathname !== route?.path) {
      return;
    }

    leftRoute.value = undefined;
    onCancel();
  }

  onMounted(() => window.addEventListener('popstate', onHistoryNavigation));
  onBeforeUnmount(() => window.removeEventListener('popstate', onHistoryNavigation));

  return {
    leftRoute
  };
}
