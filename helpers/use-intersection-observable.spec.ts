import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, ref } from 'vue';

import { useIntersectionObservable } from './use-intersection-observable';

it('observes the element that replaces a removed one', async () => {
  const observed = new Set<Element>();
  let intersect: (entries: { isIntersecting: boolean }[]) => void = () => {};
  const originalObserver = window.IntersectionObserver;
  window.IntersectionObserver = class {
    private element?: Element;
    public constructor (callback) { intersect = callback; }
    public observe (element: Element) { this.element = element; observed.add(element); }
    public disconnect () { if (this.element) observed.delete(this.element); }
  } as any;
  const onIntersect = jest.fn();

  try {
    const wrapper = mount(defineComponent({
      props: { empty: Boolean },
      setup () {
        const threshold = ref<Element | null>(null);
        useIntersectionObservable(threshold, onIntersect);
        return { threshold };
      },
      template: '<div><p v-if="empty" /><div v-else ref="threshold" class="threshold" /></div>'
    }), { propsData: { empty: false } });
    await nextTick();
    expect([...observed]).toEqual([wrapper.find('.threshold').element]);

    await wrapper.setProps({ empty: true });
    await nextTick();
    expect(observed.size).toBe(0);

    await wrapper.setProps({ empty: false });
    await nextTick();
    expect([...observed]).toEqual([wrapper.find('.threshold').element]);
    intersect([{ isIntersecting: true }]);
    expect(onIntersect).toHaveBeenCalledTimes(1);

    wrapper.destroy();
    expect(observed.size).toBe(0);
  } finally {
    window.IntersectionObserver = originalObserver;
  }
});
