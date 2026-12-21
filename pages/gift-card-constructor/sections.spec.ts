import { mockGetters, mockSettings, renderPage, resetPageState } from './page-fixtures';

describe('Gift card constructor page: marketing sections', () => {
  beforeEach(resetPageState);

  it('renders the hero above the constructor, then How it works, the reviews and the FAQ', async () => {
    const wrapper = await renderPage();
    const sections = wrapper.findAll('main > ._section').wrappers.map(section => section.classes()[0]);
    expect(sections).toEqual(['gift-cards-hero', 'gift-cards-how-it-works', 'gift-cards-reviews', 'gift-cards-faq']);
    expect(wrapper.find('main > ._constructor').element.previousElementSibling?.classList).toContain('gift-cards-hero');
    expect(wrapper.find('.gift-cards-hero h1').text()).toBe('Give the gift of imagination!');
    expect(wrapper.findAll('.gift-cards-hero ._delivery').wrappers.map(paragraph => paragraph.text())).toEqual([
      'Give your little artist something to unwrap on Christmas morning! Print a personalized Budsies Gift Card at home or order a photo print for pickup nearby. You can also send it by email in minutes or schedule it for Christmas Day.',
      'Your little artist picks what to bring to life. Our artists make it by hand.'
    ]);
    expect(wrapper.findAll('.gift-cards-how-it-works h3').wrappers.map(title => title.text()))
      .toEqual(['You send the surprise', 'Your artist creates', 'Voilà! Plushie magic!']);
    expect(wrapper.find('.gift-cards-reviews ._all-reviews').attributes('href')).toBe('/reviews/');
    expect(wrapper.find('.gift-cards-reviews [data-fera-widget]').attributes('data-fera-widget')).toBe('testimonial_carousel');
    wrapper.destroy();
  });

  it('promises scheduling in the hero only where scheduling settings exist', async () => {
    mockGetters['backend-settings/getSettingByCompositeKey'] = () => undefined;
    const wrapper = await renderPage();
    expect(wrapper.find('.gift-cards-hero ._delivery').text()).toBe('Give your little artist something to unwrap on Christmas morning! Print a personalized Budsies Gift Card at home or order a photo print for pickup nearby. You can also send it by email in minutes.');
    wrapper.destroy();
    mockGetters['backend-settings/getSettingByCompositeKey'] = (key: string) => key === 'giftCard' ? mockSettings : undefined;
  });

  it('hides the decorative artwork from screen readers', async () => {
    const wrapper = await renderPage();
    expect(wrapper.findAll('._section img')).toHaveLength(0);
    for (const art of wrapper.findAll('._photo, ._icon, ._stars').wrappers) {
      expect(art.attributes('aria-hidden')).toBe('true');
    }
    wrapper.destroy();
  });

  it('shows product turnaround in weeks and the gift card terms before the Contact Us link', async () => {
    const wrapper = await renderPage();
    const questions = wrapper.findAll('.gift-cards-faq .m-expandable-section');
    expect(questions.wrappers.map(question => question.find('h3').text())).toEqual([
      'How do gift cards get delivered?',
      'Can the gift card be used on any product?',
      'What if prices change before it’s used?',
      'What happens to any leftover balance?',
      'Is there a fee? What’s the fine print?',
      'How long does it take to make a Budsie or Selfie after the artwork is submitted?',
      'Have additional questions?'
    ]);
    expect(questions.at(0).text()).toContain('By email, right after checkout, on Christmas morning, or on a date you pick.');
    expect(questions.at(4).text()).toContain('Gift cards remain valid for 5 years after the purchase date.');
    expect(questions.at(5).text()).toContain('about 8 weeks to make a Budsie and 10 weeks to make a Selfie');
    const trigger = questions.at(0).find('button');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    await trigger.trigger('click');
    expect(trigger.attributes('aria-expanded')).toBe('true');
    const contact = questions.at(6).find('a');
    expect(contact.text()).toBe('Contact Us');
    expect(contact.attributes()).toMatchObject({ href: 'https://support.budsies.com/support/home', target: '_blank', rel: 'noopener' });
    wrapper.destroy();
  });
});
