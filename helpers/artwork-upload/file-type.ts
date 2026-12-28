const TYPES_BY_EXTENSION: Record<string, string> = {
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
  pdf: 'application/pdf'
};

// FilePond's type check lets a file without a type through, so its extension is checked instead.
export const ACCEPTED_FILES = [
  ...new Set(Object.values(TYPES_BY_EXTENSION)),
  ...Object.keys(TYPES_BY_EXTENSION).map((extension) => `.${extension}`)
].join(', ');

export function getFileType (file: File): string {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';

  // An extension such as "constructor" must not find a property every object inherits.
  return file.type || (Object.hasOwn(TYPES_BY_EXTENSION, extension) ? TYPES_BY_EXTENSION[extension] : '');
}
