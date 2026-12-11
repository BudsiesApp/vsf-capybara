import { renderPage, resetPageState } from './page-fixtures';

describe('Gift card constructor page: marketing sections', () => {
  beforeEach(resetPageState);

  it('renders the hero above the constructor, then How it works, the reviews and the FAQ', async () => {
    const wrapper = await renderPage();
    const sections = wrapper.findAll('main > ._section').wrappers.map(section => section.classes()[0]);
    expect(sections).toEqual(['gift-cards-hero', 'gift-cards-how-it-works', 'gift-cards-reviews', 'gift-cards-faq']);
    expect(wrapper.find('main > ._constructor').element.previousElementSibling?.classList).toContain('gift-cards-hero');
    expect(wrapper.find('.gift-cards-hero h1').text()).toBe('Give the gift of imagination!');
    expect(wrapper.findAll('.gift-cards-how-it-works h3').wrappers.map(title => title.text()))
      .toEqual(['You send the surprise', 'Your artist creates', 'Voilà! Plushie magic!']);
    expect(wrapper.find('.gift-cards-reviews ._all-reviews').attributes('href')).toBe('/reviews/');
    expect(wrapper.find('.gift-cards-reviews [data-fera-widget]').attributes('data-fera-widget')).toBe('testimonial_carousel');
    wrapper.destroy();
  });

  it('hides the decorative artwork from screen readers', async () => {
    const wrapper = await renderPage();
    expect(wrapper.findAll('._section img')).toHaveLength(0);
    for (const art of wrapper.findAll('._photo, ._icon, ._stars').wrappers) {
      expect(art.attributes('aria-hidden')).toBe('true');
    }
    wrapper.destroy();
  });

  it('answers the six gift card questions in an accordion, ending with a Contact Us link', async () => {
    const wrapper = await renderPage();
    const questions = wrapper.findAll('.gift-cards-faq .m-expandable-section');
    expect(questions.wrappers.map(question => question.find('h3').text())).toEqual([
      'How do gift cards get delivered?',
      'Can the gift card be used on any product?',
      'What if prices change before it’s used?',
      'What happens to any leftover balance?',
      'Is there a fee? What’s the fine print?',
      'Have additional questions?'
    ]);
    expect(questions.at(0).text()).toContain('By email, right after checkout, on Christmas morning, or on a date you pick.');
    expect(questions.at(4).text()).toContain('No fees, and the card doesn\'t expire.');
    const trigger = questions.at(0).find('button');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    await trigger.trigger('click');
    expect(trigger.attributes('aria-expanded')).toBe('true');
    const contact = questions.at(5).find('a');
    expect(contact.text()).toBe('Contact Us');
    expect(contact.attributes()).toMatchObject({ href: 'https://support.budsies.com/support/home', target: '_blank', rel: 'noopener' });
    wrapper.destroy();
  });
});
