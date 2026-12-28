import { createStoreExtension } from 'filepond';

import { Item } from 'src/modules/file-storage';

interface ArtworkStoreProps {
  upload: (file: File, onProgress: (event: ProgressEvent) => void) => Promise<Item>,
  onStored: (item: Item) => void
}

async function fetchSavedFile (url: string, signal: AbortSignal): Promise<File> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Failed to load the saved file: ${response.status}`);
  }

  const blob = await response.blob();
  const name = decodeURIComponent(url.split('?')[0].split('/').pop() || 'file');

  return new File([blob], name, { type: blob.type });
}

export const ArtworkStore = createStoreExtension<ArtworkStoreProps & { shouldStore: () => boolean }>({
  name: 'ArtworkStore',
  props: {
    upload: () => Promise.reject(new Error('Upload is not configured')),
    onStored: () => {},
    shouldStore: () => true
  },
  factory: ({ props }) => ({
    async storeEntry (entry, { onprogress, signal }) {
      let abort = (): void => {};
      // The request itself is left to finish: its progress and result are ignored.
      const aborted = new Promise<never>((resolve, reject) => {
        abort = () => reject(signal.reason);
        signal.addEventListener('abort', abort, { once: true });
      });

      try {
        const item = await Promise.race([
          props.upload((entry as unknown as { file: File }).file, (event) => {
            if (!signal.aborted) {
              onprogress(event);
            }
          }),
          aborted
        ]);

        props.onStored(item);

        return item.id;
      } finally {
        signal.removeEventListener('abort', abort);
      }
    },
    restoreEntry: (id, entry, { signal }) => fetchSavedFile((entry as unknown as { src: string }).src, signal),
    // Nothing is deleted on the server.
    releaseEntry: async () => true
  })
});
