import Vue from 'vue';
import { mockGetters, mockSettings, renderAmountPage, renderPage, resetPageState } from './page-fixtures';

describe('Gift card constructor page: marketing sections', () => {
  beforeEach(resetPageState);

  it('renders the hero above the constructor, then How it works, the reviews and the FAQ', async () => {
    const wrapper = await renderPage();
    const sections = wrapper.findAll('main > ._section').wrappers.map(section => section.classes()[0]);
    expect(sections).toEqual(['gift-cards-hero', 'gift-cards-how-it-works', 'gift-cards-reviews', 'gift-cards-faq']);
    expect(wrapper.find('main > ._constructor').element.previousElementSibling?.classList).toContain('gift-cards-hero');
    expect(wrapper.find('.gift-cards-hero h1').text()).toBe('For your favorite pet person');
    expect(wrapper.find('.gift-cards-hero ._delivery').text()).toBe('Want something to wrap? Print your personalized gift card at home or order a photo print for pickup nearby. You can also send it by email in minutes or on the date you choose.');
    expect(wrapper.find('.gift-cards-how-it-works h2').text()).toBe('From favorite photos to a familiar face');
    expect(wrapper.findAll('.gift-cards-how-it-works h3').wrappers.map(title => title.text()))
      .toEqual(['You send a gift card', 'Your friend uploads their photos', 'We make the plush']);
    expect(wrapper.find('.gift-cards-reviews h2').text()).toBe('Meet the pets behind the plushies');
    expect(wrapper.find('.gift-cards-reviews ._all-reviews').attributes('href')).toBe('/reviews/');
    expect(wrapper.find('.gift-cards-reviews [data-fera-widget]').attributes('data-fera-widget')).toBe('testimonial_carousel');
    wrapper.destroy();
  });

  it('shows no Budsies content, drawing, kit or start button on any step', async () => {
    const wrapper = await renderPage();
    for (const step of [1, 2, 3]) {
      (wrapper.findComponent({ name: 'GiftCardConstructor' }).vm as any).step = step;
      await Vue.nextTick();
      expect(wrapper.text()).not.toMatch(/budsie|drawing|draw |creativity kit|start your gift card/i);
      expect(wrapper.find('main').html()).not.toMatch(/budsies/i);
    }
    wrapper.destroy();
  });

  it('promises a chosen delivery date only where scheduling settings exist', async () => {
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => undefined;
    const wrapper = await renderAmountPage();
    expect(wrapper.find('.gift-cards-hero ._delivery').text()).toBe('Want something to wrap? Print your personalized gift card at home or order a photo print for pickup nearby. You can also send it by email in minutes.');
    expect(wrapper.find('.gift-cards-how-it-works').text()).not.toContain('choose when');
    expect(wrapper.find('.gift-cards-faq').text()).not.toContain('date you pick');
    expect(wrapper.find('.constructor-summary ._reassurance').text()).toBe('Arrives by email in minutes.');
    wrapper.destroy();
    mockGetters['backend-settings/getSettingByCompositeKey'] = (key: string) => key === 'giftCard' ? mockSettings : undefined;
  });

  it('hides the page artwork from screen readers', async () => {
    const wrapper = await renderPage();
    for (const art of wrapper.findAll('.gift-cards-hero ._art, ._stars').wrappers) {
      expect(art.attributes('aria-hidden')).toBe('true');
    }
    for (const image of wrapper.findAll('.gift-cards-how-it-works img').wrappers) {
      expect(image.attributes('alt')).toBe('');
      expect(image.attributes('aria-hidden')).toBe('true');
    }
    wrapper.destroy();
  });

  it('answers the gift card questions and links Petsies support from the last one', async () => {
    const wrapper = await renderPage();
    const questions = wrapper.findAll('.gift-cards-faq .m-expandable-section');
    expect(questions.wrappers.map(question => question.find('h3').text())).toEqual([
      'How do gift cards get delivered?',
      'Can the gift card be used on any product?',
      'What if prices change before it’s used?',
      'What happens to any leftover balance?',
      'Is there a fee? What’s the fine print?',
      'Still have questions?'
    ]);
    expect(questions.at(0).text()).toContain('By email, right after checkout or on a date you pick.');
    expect(questions.at(2).text()).toContain('larger or longer variant');
    expect(questions.at(4).text()).toContain('Gift cards remain valid for 5 years after the purchase date.');
    const trigger = questions.at(0).find('button');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    await trigger.trigger('click');
    expect(trigger.attributes('aria-expanded')).toBe('true');
    const contact = questions.at(5).find('a');
    expect(contact.text()).toBe('Contact Us');
    expect(contact.attributes()).toMatchObject({ href: 'https://support.mypetsies.com/support/home', target: '_blank', rel: 'noopener' });
    wrapper.destroy();
  });
});
