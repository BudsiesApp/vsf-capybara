import type { FilePondEntry } from 'filepond';
import {
  createEntryLoadState,
  createEntryStoreState,
  createFilePondEntryList,
  withNodeTree
} from 'filepond/templates';

import { getFileType } from './file-type';
import { getStatuses } from './get-statuses';

const svg = (path: string) => `<svg viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg"><path d="${path}" fill="currentColor"/></svg>`;

const REMOVE = 'M11.586 13l-2.293 2.293a1 1 0 0 0 1.414 1.414L13 14.414l2.293 2.293a1 1 0 0 0 1.414-1.414L14.414 13l2.293-2.293a1 1 0 0 0-1.414-1.414L13 11.586l-2.293-2.293a1 1 0 0 0-1.414 1.414L11.586 13z';

export const icons = {
  remove: svg(REMOVE),
  revert: svg(REMOVE),
  store: svg('M10.81 9.185l-.038.02A4.997 4.997 0 0 0 8 13.683a5 5 0 0 0 5 5 5 5 0 0 0 5-5 1 1 0 0 1 2 0A7 7 0 1 1 9.722 7.496l-.842-.21a.999.999 0 1 1 .484-1.94l3.23.806c.535.133.86.675.73 1.21l-.804 3.233a.997.997 0 0 1-1.21.73.997.997 0 0 1-.73-1.21l.23-.928v-.002z'),
  // Only the progress ring is shown during an upload.
  abort: svg('')
};

export const texts = { assistAbort: 'tap to cancel', assistUndo: 'tap to undo', store: 'Retry', revert: 'Undo' };

const INVALID_TYPE = ['File is of invalid type', 'Expects image/gif, image/jpeg, image/png, image/heic, image/heif or application/pdf'];
const ERRORS: Record<string, string[]> = {
  STORE_ERROR: ['Error during upload', 'tap to retry'],
  VALIDATION_FILE_MIME_TYPE_MISMATCH: INVALID_TYPE,
  VALIDATION_FILE_EXTENSION_MISMATCH: INVALID_TYPE,
  VALIDATION_FILE_SIZE_OVERFLOW: ['File is too large', 'Maximum file size is 20 MB']
};
const PREVIEW_TYPES = ['image/gif', 'image/jpeg', 'image/png'];

const hasStatus = (entry: FilePondEntry, ...codes: string[]) => getStatuses(entry).some(({ code }) => codes.includes(code));
const isUploading = (entry: FilePondEntry) => hasStatus(entry, 'STORE_QUEUED', 'STORE_BUSY');
const getFile = (entry: FilePondEntry) => (entry as { file?: File | null }).file;

function getError (entry: FilePondEntry): string[] | undefined {
  const status = getStatuses(entry).find(({ type }) => type === 'error');

  return status && (ERRORS[status.subcode || ''] || ERRORS[status.code] || ['Error during load', '']);
}

function getState (entry: FilePondEntry): string {
  if (hasStatus(entry, 'STORE_ERROR')) {
    return 'failed';
  }

  if (getError(entry)) {
    return 'invalid';
  }

  if (hasStatus(entry, 'STORE_COMPLETE')) {
    return 'complete';
  }

  return isUploading(entry) ? 'uploading' : 'idle';
}

function getPreviewUrl (entry: FilePondEntry): string | undefined {
  const file = getFile(entry);

  if (!file || !PREVIEW_TYPES.includes(getFileType(file))) {
    return undefined;
  }

  return (entry.extensionState.ObjectURLResource as { value?: string } | undefined)?.value;
}

// The same rounding as FilePond 4: whole kilobytes, one decimal for megabytes.
function formatSize (size: number): string {
  if (size < 1000) {
    return `${size} bytes`;
  }

  if (size < 1000000) {
    return `${Math.floor(size / 1000)} KB`;
  }

  return `${(size / 1000000).toFixed(1).replace('.0', '')} MB`;
}

// Template nodes and their data are untyped.
const createText = (key: string, index: number) => ({
  key,
  tag: 'div',
  data: ({ entry }: any) => ({ text: getError(entry)?.[index] ?? '' }),
  attrs: { part: key },
  children: '{{text}}'
});

// The photo tile: the preview fills it, with the file details and controls on top.
export function createTile () {
  const template = createFilePondEntryList();
  const tree = withNodeTree(template) as any;

  tree.update('entry-list-item', (node: any) => {
    const getProps = node.props;
    node.props = (data: any) => ({ ...getProps(data), part: `${getProps(data).part} is-${getState(data.entry)}` });
  });
  tree.update('file-info', (node: any) => {
    node.attrs = { ...node.attrs, style: 'margin-right: 0.5em;' };
  });
  tree.update('file-info-sub', (node: any) => {
    node.data = ({ size, isWaiting }: any) => typeof size === 'number' ? { text: formatSize(size), isWaiting } : {};
    node.children = '{{text}}';
  });
  tree
    .replace('entry-load-state', {
      if: {
        test: ({ entry }: any) => !isUploading(entry) && !hasStatus(entry, 'STORE_COMPLETE'),
        then: createEntryLoadState()
      }
    })
    .replace('entry-store-state', {
      if: {
        test: ({ entry }: any) => getState(entry) !== 'invalid' && !hasStatus(entry, 'STORE_RESTORE_COMPLETE'),
        then: createEntryStoreState()
      }
    })
    .replace('entry-status', {
      if: {
        test: ({ entry }: any) => !!getError(entry),
        then: {
          key: 'tile-error',
          tag: 'div',
          attrs: ({ ariaId }: any) => ({ id: `${ariaId}-status`, part: 'tile-error', role: 'status' }),
          children: [createText('tile-error-main', 0), createText('tile-error-sub', 1)]
        }
      }
    });
  tree.find('entry').append({
    if: {
      test: ({ entry }: any) => {
        const file = getFile(entry);

        return !!file && getFileType(file).startsWith('image/') && getState(entry) !== 'invalid';
      },
      then: {
        key: 'tile-photo',
        tag: 'div',
        attrs: { part: 'tile-photo' },
        children: [
          {
            if: {
              test: ({ entry }: any) => !!getPreviewUrl(entry),
              // A plain <img> keeps the photo's rotation, FilePond's image view does not.
              then: {
                key: 'tile-image',
                tag: 'img',
                attrs: ({ entry }: any) => ({ part: 'tile-image', src: getPreviewUrl(entry), alt: '' })
              }
            }
          },
          { key: 'tile-shade', tag: 'div', attrs: { part: 'tile-shade' } },
          { key: 'tile-tint', tag: 'div', attrs: { part: 'tile-tint' } }
        ]
      }
    }
  });

  return template;
}
