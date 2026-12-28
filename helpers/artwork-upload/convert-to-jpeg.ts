import { createTransformExtension } from 'filepond';

import { getFileType } from './file-type';

const JPEG = 'image/jpeg';

// iPhones cannot draw larger pictures.
const MAX_IOS_PIXELS = 4096 * 4096;

// Opens the photo the way the preview does, so what can be shown can also be converted.
async function decode (file: File): Promise<HTMLImageElement | undefined> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;

  try {
    await image.decode();

    return image;
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function convertToJpeg (file: File): Promise<File | null> {
  const image = await decode(file);

  if (!image) {
    return null;
  }

  const pixels = image.naturalWidth * image.naturalHeight;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const scale = isIOS && pixels > MAX_IOS_PIXELS ? Math.sqrt(MAX_IOS_PIXELS / pixels) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(image.naturalWidth * scale);
  canvas.height = Math.floor(image.naturalHeight * scale);
  const context = canvas.getContext('2d');
  context?.drawImage(image, 0, 0, canvas.width, canvas.height);

  // Without a context the canvas stays blank and would be encoded as a black picture.
  const blob = context && await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, JPEG));

  if (!blob) {
    throw new Error('Failed to convert the image to JPEG');
  }

  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: JPEG });
}

// A JPEG goes out untouched, any other image becomes a JPEG, and an image this browser cannot open
// (HEIC outside Safari) goes out untouched. FilePond's own converter damages rotated photos and
// rejects images it cannot open.
export const ConvertToJpeg = createTransformExtension({
  name: 'ConvertToJpeg',
  props: { actionTransform: 'convertToJpeg', shouldTransform: () => true },
  factory: () => ({
    canTransformEntry: (entry) => {
      if (!('file' in entry) || !(entry.file instanceof File)) {
        return false;
      }

      const type = getFileType(entry.file);

      return type.startsWith('image/') && type !== JPEG;
    },
    // No result means the original is sent.
    transformEntry: async (entry) => 'file' in entry ? convertToJpeg(entry.file as File) : null
  })
});
