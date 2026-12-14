import routes from './index';

jest.mock('theme/helpers/use-product-form-layout', () => ({
  LayoutType: { WITH_IMAGES_GALLERY: 'with-images-gallery', VERTICAL: 'vertical', PHRASE_PILLOW: 'phrase-pillow', CREATION_WIZARD: 'creation-wizard' }
}));

it('preserves other designs and takes the front design from the alias path', () => {
  const route = routes.find(item => item.name === 'pillowSideDesign-product-redirect');
  const result = route.redirect({
    params: { parentSku: 'Example' },
    query: { customization: ['front_design.old', 'back_design.heart'], back_design: 'legacy', utm_source: 'test' }
  });
  expect(result).toEqual({
    name: 'phrase-pillow-customize',
    query: { customization: ['back_design.heart', 'front_design.phrasePetsiesExample'] }
  });
});

it('converts an incoming legacy back design', () => {
  const route = routes.find(item => item.name === 'pillowSideDesign-product-redirect');
  const result = route.redirect({ params: { parentSku: 'Example' }, query: { back_design: 'heart' } });
  expect(result.query.customization).toEqual(['back_design.heart', 'front_design.phrasePetsiesExample']);
});
