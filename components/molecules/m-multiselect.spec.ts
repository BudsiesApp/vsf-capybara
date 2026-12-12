import Vue from 'vue';
import { mount } from '@vue/test-utils';
import MMultiselect from './m-multiselect.vue';

jest.mock('@storefront-ui/vue', () => ({ SfChevron: { name: 'SfChevron', render: (h: any) => h('span') } }));
jest.mock('@storefront-ui/vue/src/utilities/mobile-observer', () => ({
  mapMobileObserver: () => ({ isMobile: () => false }),
  unMapMobileObserver: jest.fn()
}));
jest.mock('src/modules/error-logging', () => ({ logAutocompleteOptionNotFound: jest.fn() }));

const states: { id: number; name: string; code: string }[] = require('@vue-storefront/i18n/resource/states.json').US;
const countries: { code: string; name: string }[] = require('@vue-storefront/i18n/resource/countries.json');
const stateOptions = [
  { value: 'unknown', name: "I don't know" },
  ...states.map(({ id, name, code }) => ({ value: String(id), name, code }))
];

const mountStates = (value = 'unknown') => mount(MMultiselect, {
  propsData: {
    value,
    options: stateOptions,
    idField: 'value',
    labelField: 'name',
    labelledBy: 'state-label',
    required: false,
    preventDeselect: true,
    preserveOrder: true,
    searchFields: ['name', 'code']
  }
});
const mountCountries = (extra: Record<string, unknown> = {}) => mount(MMultiselect, {
  propsData: { value: 'US', options: countries, idField: 'code', labelField: 'name', labelledBy: 'country-label', ...extra }
});
const type = async (wrapper: ReturnType<typeof mount>, text: string) => {
  const input = wrapper.find('.multiselect__input');
  await input.trigger('focus');
  (input.element as HTMLInputElement).value = text;
  await input.trigger('input');
  await Vue.nextTick();
};
const shown = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('.multiselect__element .multiselect__option').wrappers
  .filter(option => option.element.parentElement?.style.display !== 'none').map(option => option.text());

describe('MMultiselect opt-in state search', () => {
  it('finds a state by its code and keeps the full name as the label', async () => {
    const wrapper = mountStates();
    await type(wrapper, 'nY');
    const matches = shown(wrapper);
    expect(matches).toContain('New York');
    expect(matches.every(name => !/\bNY\b/.test(name))).toBe(true);
    await wrapper.findAll('.multiselect__element .multiselect__option').wrappers.find(option => option.text() === 'New York')?.trigger('click');
    expect(wrapper.emitted('input')?.slice(-1)[0]).toEqual([String(states.find(state => state.code === 'NY')?.id)]);
    await wrapper.setProps({ value: String(states.find(state => state.code === 'NY')?.id) });
    expect(wrapper.find('.multiselect__single').text()).toBe('New York');
    expect((wrapper.find('.multiselect__input').element as HTMLInputElement).value).toBe('New York');
    wrapper.destroy();
  });

  it('offers each Armed Forces destination separately for AE', async () => {
    const wrapper = mountStates();
    await type(wrapper, 'AE');
    const aeNames = states.filter(state => state.code === 'AE').map(state => state.name);
    expect(aeNames).toHaveLength(4);
    expect(shown(wrapper)).toEqual(expect.arrayContaining(aeNames));
    wrapper.destroy();
  });

  it('matches partial names ignoring case, restores the list when the query is cleared or dismissed', async () => {
    const wrapper = mountStates();
    await type(wrapper, 'yOr');
    expect(shown(wrapper)).toContain('New York');
    await type(wrapper, '');
    expect(shown(wrapper)).toHaveLength(stateOptions.length);
    expect(shown(wrapper)[0]).toBe("I don't know");
    await type(wrapper, 'zzzz');
    expect(shown(wrapper)).toHaveLength(0);
    wrapper.find('.multiselect__input').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await Vue.nextTick();
    await Vue.nextTick();
    expect(shown(wrapper)).toHaveLength(stateOptions.length);
    expect(wrapper.emitted('input')).toBeUndefined();
    wrapper.destroy();
  });

  it('stays optional for assistive technology yet cannot be cleared', async () => {
    const wrapper = mountStates('12');
    expect(wrapper.find('.multiselect__input').attributes('aria-required')).toBeUndefined();
    await wrapper.findAll('.multiselect__element .multiselect__option').wrappers.find(option => option.text() === 'California')?.trigger('click');
    expect(wrapper.emitted('input')).toBeUndefined();
    expect(wrapper.find('.multiselect__single').text()).toBe('California');
    wrapper.destroy();
  });
});

describe('MMultiselect default consumers', () => {
  it('keeps sorting, name search and required behaviour', async () => {
    const wrapper = mountCountries({ options: [{ code: 'ZA', name: 'South Africa' }, { code: 'CA', name: 'Canada' }, { code: 'US', name: 'United States' }] });
    expect(wrapper.findAll('.multiselect__element .multiselect__option').wrappers.map(option => option.text())).toEqual(['Canada', 'South Africa', 'United States']);
    await type(wrapper, 'nAd');
    expect(shown(wrapper)).toEqual(['Canada']);
    await type(wrapper, 'za');
    expect(shown(wrapper)).toEqual([]);
    expect(wrapper.find('.multiselect__input').attributes('aria-required')).toBe('true');
    await type(wrapper, '');
    await wrapper.findAll('.multiselect__element .multiselect__option').wrappers.find(option => option.text() === 'United States')?.trigger('click');
    expect(wrapper.emitted('input')).toBeUndefined();
    wrapper.destroy();
  });
});
