import { isServer } from '@vue-storefront/core/helpers';
import { onBeforeUnmount, onMounted, Ref, watch } from 'vue';
import { adaptGiftCardImage } from 'src/modules/gift-card/helpers/amasty-contract';
import { designBackground, designBackgroundSources, designThumbnail } from './design-images';

type Design = ReturnType<typeof adaptGiftCardImage>;

function preloadThumbnail (design: Design) {
  const image = new Image();
  image.fetchPriority = 'low';
  image.src = designThumbnail(design);
}

// The srcset goes first so the browser picks the candidate the visible preview will use.
function preloadBackground (design: Design) {
  const image = new Image();
  image.fetchPriority = 'low';
  image.srcset = designBackgroundSources(design).srcset.join(', ');
  image.src = designBackground(design);
}

function preloadAll (designs: Design[]) {
  const firstMemorial = designs.find(design => design.isMemorial);
  if (firstMemorial) preloadBackground(firstMemorial);
  designs.forEach(preloadThumbnail);
  designs.forEach(design => {
    if (design !== firstMemorial) preloadBackground(design);
  });
}

// Fetches every design's images in one low-priority batch once the page has loaded, so Step 2 and design changes show them at once.
export function useDesignImagePreload (designs: Ref<Design[]>) {
  let cancel = () => {};
  const schedule = (list: Design[]) => {
    const run = () => preloadAll(list);
    const startIdle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        const handle = window.requestIdleCallback(run);
        cancel = () => window.cancelIdleCallback(handle);
        return;
      }
      const timer = setTimeout(run, 0);
      cancel = () => clearTimeout(timer);
    };
    if (document.readyState === 'complete') {
      startIdle();
      return;
    }
    window.addEventListener('load', startIdle, { once: true });
    cancel = () => window.removeEventListener('load', startIdle);
  };

  onMounted(() => {
    if (isServer) return;
    if (designs.value.length) {
      schedule(designs.value);
      return;
    }
    const stop = watch(designs, list => {
      if (!list.length) return;
      stop();
      schedule(list);
    });
    cancel = stop;
  });
  onBeforeUnmount(() => cancel());
}
