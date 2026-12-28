import { ConvertToJpeg } from './convert-to-jpeg';

// Jest cannot resolve FilePond's import-only exports.
jest.mock('filepond', () => ({ createTransformExtension: (options) => options }), { virtual: true });

const { canTransformEntry, transformEntry } = (ConvertToJpeg as any).factory();
const png = { file: new File(['x'], 'photo.png', { type: 'image/png' }) };

beforeAll(() => {
  URL.createObjectURL = jest.fn(() => 'blob:photo');
  URL.revokeObjectURL = jest.fn();
  Object.assign(HTMLImageElement.prototype, { decode: () => Promise.resolve() });
});

afterEach(() => jest.restoreAllMocks());

describe('artwork JPEG conversion', () => {
  it.each([
    ['there is no canvas context', null, new Blob(['x'])],
    ['the picture cannot be encoded', { drawImage: jest.fn() }, null]
  ])('fails when %s', async (_, context, blob) => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as any);
    jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((resolve) => resolve(blob));

    await expect(transformEntry(png)).rejects.toThrow('Failed to convert');
  });

  it('leaves alone a file whose extension only names an inherited property', () => {
    expect(canTransformEntry({ file: new File(['x'], 'bad.constructor') })).toBe(false);
    expect(canTransformEntry({ file: new File(['x'], 'bad.__proto__') })).toBe(false);
  });
});
