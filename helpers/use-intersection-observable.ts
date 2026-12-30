import { Ref, onUnmounted, watch } from 'vue';

export function useIntersectionObservable (
  observableElement: Ref<Element | null>,
  onIntersectHandler: () => void,
  intersectionObserverOptions: IntersectionObserverInit = {
    threshold: 1
  }
): void {
  let intersectionObserver: IntersectionObserver | undefined;

  function intersectionObserverCallback (
    entries: IntersectionObserverEntry[]
  ) {
    const entry = entries[0];

    if (!entry || !entry.isIntersecting) {
      return;
    }

    onIntersectHandler();
  }

  watch(observableElement, (element) => {
    intersectionObserver?.disconnect();

    if (!element) {
      return;
    }

    intersectionObserver = new IntersectionObserver(
      intersectionObserverCallback,
      intersectionObserverOptions
    );

    intersectionObserver.observe(element);
  });

  onUnmounted(() => {
    intersectionObserver?.disconnect();
  });
}
