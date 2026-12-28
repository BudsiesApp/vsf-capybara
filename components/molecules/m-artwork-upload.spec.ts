import { readFileSync } from 'fs';
import { join } from 'path';

import { mount, Wrapper } from '@vue/test-utils';
import Vue from 'vue';

import MArtworkUpload from './m-artwork-upload.vue';

const mockStore = { commit: jest.fn(), dispatch: jest.fn() };

// Jest cannot resolve FilePond's import-only exports; the real package is exercised in the browser.
jest.mock('filepond', () => ({
  createStoreExtension: ({ props, factory }) => ({ name: 'ArtworkStore', props, factory }),
  createTransformExtension: () => 'ConvertToJpeg'
}), { virtual: true });
jest.mock('filepond/extensions', () => ({
  FileSizeValidator: 'FileSizeValidator',
  ObjectURLResource: 'ObjectURLResource'
}), { virtual: true });
jest.mock('theme/helpers/artwork-upload/define-artwork-file-pond', () => ({ defineArtworkFilePond: jest.fn() }));
jest.mock('@vue-storefront/core/application-services', () => ({ useStore: () => mockStore }));
jest.mock('@vue-storefront/core/compatibility/plugins/event-bus', () => ({ $on: jest.fn(), $off: jest.fn() }));
jest.mock('theme/helpers/get-current-theme-class', () => () => '-skin-petsies');

Vue.config.ignoredElements = ['file-pond'];

const saved = { id: 'saved', url: '/artworks/saved.jpg' };
const item = (id: string) => ({ id, url: `/artworks/${id}.jpg` });

function entry (value?: string, ...statuses: { type: string, code: string }[]) {
  return {
    state: { value },
    extensionState: Object.fromEntries(statuses.map((status, index) => [index, { status }]))
  };
}

const queued = () => entry(undefined, { type: 'system', code: 'STORE_QUEUED' });

// Every event in the order the field emitted them.
const events: string[] = [];
const listeners = Object.fromEntries(['file-added', 'file-processed', 'file-removed', 'is-busy-changed']
  .map((name) => [name, (value: any) => events.push(`${name}:${value?.id ?? value}`)]));

// Every field listens on the document until it is destroyed.
const mounted: Wrapper<Vue>[] = [];

function mountUpload (propsData: Record<string, unknown> = {}, translate = (key: string) => key) {
  const wrapper = mount(MArtworkUpload, {
    propsData: { productId: 'backend-product', uploadUrl: 'https://uploads.example.test/upload', ...propsData },
    listeners,
    mocks: { $t: translate },
    provide: {
      FileProcessingRepositoryFactory: { create: () => 'repository' }
    }
  });
  mounted.push(wrapper);

  return wrapper;
}

function pond (wrapper: Wrapper<Vue>) {
  return wrapper.find('file-pond').element as HTMLElement & {
    entries: unknown[],
    extensions: unknown[],
    insertEntries: jest.Mock
  };
}

async function settle (): Promise<void> {
  for (let i = 0; i < 6; i++) {
    await Vue.nextTick();
  }
}

async function changeEntries (wrapper: Wrapper<Vue>, ...entries: unknown[]): Promise<void> {
  pond(wrapper).dispatchEvent(new CustomEvent('entrieschange', { detail: entries }));
  await settle();
}

function createStore (wrapper: Wrapper<Vue>) {
  const [extension, props] = pond(wrapper).extensions[3] as [any, any];

  return extension.factory({ props: { ...extension.props, ...props } });
}

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.destroy());
});

beforeEach(() => {
  jest.clearAllMocks();
  events.length = 0;
  mockStore.dispatch.mockImplementation((_, { file }) => Promise.resolve(item(file.name)));
});

describe('artwork upload presentation', () => {
  it('shows the prompt and button only while the field has room', async () => {
    const wrapper = mountUpload({ allowMultiple: true, maxFiles: 2, initialItems: [saved] });

    expect(wrapper.find('._label').text()).toContain('Drag + Drop or');
    expect(wrapper.find('button[data-browse]').text()).toBe('Select File');
    expect(wrapper.classes()).toEqual(['m-artwork-upload', '_drop-zone', '-skin-petsies', '-multiple-items']);

    await changeEntries(wrapper, entry('saved'), queued());
    expect(wrapper.find('._label').exists()).toBe(false);

    await changeEntries(wrapper, entry('saved'));
    expect(wrapper.find('button[data-browse]').exists()).toBe(true);
  });

  it('gives the browse button the current accessibility attributes', async () => {
    const wrapper = mountUpload({ ariaLabelledby: 'title', ariaDescribedby: 'error', ariaInvalid: 'true' });
    const button = wrapper.find('button[data-browse]');

    expect(button.attributes()).toMatchObject({
      'aria-labelledby': 'title', 'aria-describedby': 'error', 'aria-invalid': 'true'
    });

    await wrapper.setProps({ ariaDescribedby: undefined, ariaInvalid: 'false' });
    expect(button.attributes('aria-describedby')).toBeUndefined();
    expect(button.attributes('aria-invalid')).toBe('false');
  });

  it('tells screen readers how many photos a disabled field holds', async () => {
    const wrapper = mountUpload({ allowMultiple: true, initialItems: [saved] });
    expect(wrapper.find('.sr-only').exists()).toBe(false);

    await wrapper.setProps({ disabled: true });
    expect(wrapper.find('.sr-only').text()).toBe('1 photo selected');

    await changeEntries(wrapper, entry('saved'), entry('second'));
    expect(wrapper.find('.sr-only').text()).toBe('{count} photos selected');

    await changeEntries(wrapper);
    expect(wrapper.find('.sr-only').exists()).toBe(false);
  });

  it('returns focus to the browse button after the last photo is removed', async () => {
    const wrapper = mountUpload({ initialItems: [saved] });
    document.body.appendChild(wrapper.element);
    await changeEntries(wrapper, entry('saved'));

    await changeEntries(wrapper);

    expect(document.activeElement).toBe(wrapper.find('button[data-browse]').element);
  });

  it.each([
    [null, '1', '2'],
    [1, '1', '1'],
    [2, '1', '1'],
    [3, '1', '2'],
    [5, '1', '2']
  ])('uses translated order history texts and reserves rows for max %s', (maxFiles, rows, mobileRows) => {
    const wrapper = mountUpload({ appearance: 'order-history', allowMultiple: true, maxFiles }, key => `t:${key}`);
    const style = (wrapper.element as HTMLElement).style;

    expect(wrapper.classes()).toContain('-appearance-order-history');
    expect(wrapper.find('._label').text()).toContain('t:Drag + Drop photos or');
    expect(wrapper.find('button[data-browse]').text()).toBe('t:Select Photos');
    expect(style.getPropertyValue('--artwork-upload-reserved-rows')).toBe(rows);
    expect(style.getPropertyValue('--artwork-upload-reserved-rows-mobile')).toBe(mobileRows);
  });

  it('keeps the order history warning as an empty polite live region until it is shown', async () => {
    const wrapper = mountUpload({ appearance: 'order-history', initialItems: [saved] });
    const warning = wrapper.find('._error-text');

    expect(warning.attributes('aria-live')).toBe('polite');
    expect(warning.text()).toBe('');

    // A drop without files, such as dragged text, warns about nothing.
    await wrapper.find('._dropzone-overlay').trigger('drop', { dataTransfer: { files: [] } });
    expect(warning.text()).toBe('');

    await wrapper.find('._dropzone-overlay').trigger('drop', { dataTransfer: { files: [new File(['x'], 'photo.jpg')] } });
    expect(warning.text()).toBe('You can only upload {count} files');
    expect(warning.classes()).toContain('-active');
  });
});

describe('artwork upload events', () => {
  it('passes saved photos to FilePond to restore, without uploading or reporting them', async () => {
    const wrapper = mountUpload({ initialItems: [saved] });

    expect(pond(wrapper).entries).toEqual([{ src: saved.url, state: { value: 'saved', load: true } }]);

    await changeEntries(wrapper, entry('saved'));

    expect(events).toEqual([]);
  });

  it('uploads through the store and reports each item before its completion, one at a time', async () => {
    const wrapper = mountUpload({ allowMultiple: true, maxFiles: 3 });
    const store = createStore(wrapper);
    const options = { signal: new AbortController().signal, onprogress: jest.fn() };

    await changeEntries(wrapper, queued(), queued());
    await store.storeEntry({ file: new File([], 'a') }, options);
    await store.storeEntry({ file: new File([], 'b') }, options);

    expect(mockStore.dispatch).toHaveBeenCalledWith('ui/uploadArtwork', expect.objectContaining({
      repository: 'repository', productId: 'backend-product'
    }));

    pond(wrapper).dispatchEvent(new CustomEvent('entrieschange', { detail: [entry('a'), entry('b')] }));
    // The second completion waits until the form has received the first one.
    expect(wrapper.emitted('file-processed')).toEqual([['a']]);
    await settle();

    expect(events).toEqual([
      'is-busy-changed:true',
      'file-added:a',
      'file-added:b',
      'file-processed:a',
      'file-processed:b',
      'is-busy-changed:false'
    ]);
  });

  it('stays busy until every new file has finished or failed', async () => {
    const wrapper = mountUpload({ allowMultiple: true });
    const failed = entry(undefined, { type: 'error', code: 'STORE_ERROR' });

    await changeEntries(wrapper, queued(), entry());
    await changeEntries(wrapper, failed, entry());
    expect(wrapper.emitted('is-busy-changed')).toEqual([[true]]);

    await changeEntries(wrapper, failed);
    expect(wrapper.emitted('is-busy-changed')).toEqual([[true], [false]]);

    await changeEntries(wrapper, queued());
    expect(wrapper.emitted('is-busy-changed')).toEqual([[true], [false], [true]]);
  });

  it('settles a cancelled upload at once and ignores its late response', async () => {
    let respond: (value: unknown) => void = () => {};
    mockStore.dispatch.mockReturnValue(new Promise((resolve) => { respond = resolve; }));
    const wrapper = mountUpload();
    const controller = new AbortController();
    const reason = new Error('cancelled');
    const result = createStore(wrapper).storeEntry(
      { file: new File([], 'a') },
      { signal: controller.signal, onprogress: jest.fn() }
    );

    Object.defineProperty(controller.signal, 'reason', { value: reason });
    controller.abort();

    await expect(result).rejects.toBe(reason);
    respond(item('a'));
    await settle();
    expect(wrapper.emitted('file-added')).toBeUndefined();
  });

  it('reports one removal for each stored photo that leaves the field', async () => {
    const wrapper = mountUpload({ allowMultiple: true, initialItems: [saved] });
    const failedPreview = entry('saved', { type: 'error', code: 'STORE_RESTORE_ERROR' });
    await changeEntries(wrapper, failedPreview, entry('new'));

    await changeEntries(wrapper, entry('new'));
    await changeEntries(wrapper, entry('new'));
    await changeEntries(wrapper);

    expect(wrapper.emitted('file-removed')).toEqual([['saved'], ['new']]);
    expect(wrapper.emitted('is-busy-changed')).toBeUndefined();
  });

  it('releases the preview URLs when the field is destroyed', async () => {
    const revoke = jest.fn();
    URL.revokeObjectURL = revoke;
    const wrapper = mountUpload();
    await changeEntries(wrapper, { ...entry('saved'), extensionState: { resource: {}, ObjectURLResource: { value: 'blob:preview' } } }, entry());

    wrapper.destroy();
    mounted.pop();

    expect(revoke.mock.calls).toEqual([['blob:preview']]);
  });

  it('resets to the form value without reporting removals', async () => {
    const wrapper = mountUpload({ initialItems: [saved] });
    await changeEntries(wrapper, entry('saved'));

    await wrapper.setProps({ initialItems: [] });
    await settle();
    await changeEntries(wrapper);

    expect(pond(wrapper).entries).toEqual([]);
    expect(wrapper.emitted('file-removed')).toBeUndefined();
  });

  it('keeps a pending upload when the form echoes the removal of the last stored photo', async () => {
    const wrapper = mountUpload({ allowMultiple: true, initialItems: [saved] });
    await changeEntries(wrapper, entry('saved'), queued());
    await changeEntries(wrapper, queued());
    const entries = pond(wrapper).entries;

    await wrapper.setProps({ initialItems: [] });
    await settle();

    expect(pond(wrapper).entries).toBe(entries);
  });
});

describe('artwork upload input', () => {
  it('adds gallery blobs as named files and projects the stored IDs', async () => {
    const wrapper = mountUpload({ initialItems: [saved] });
    const vm = wrapper.vm as any;
    pond(wrapper).insertEntries = jest.fn();

    vm.uploadFiles([new Blob(['x'], { type: 'image/jpeg' })]);

    const [[file]] = pond(wrapper).insertEntries.mock.calls[0];
    expect([file.name, file.type]).toEqual(['image.jpg', 'image/jpeg']);
    expect(vm.getFiles()).toEqual([{ serverId: 'saved' }]);

    await wrapper.setProps({ disabled: true });
    vm.uploadFiles([file]);
    expect(pond(wrapper).insertEntries).toHaveBeenCalledTimes(1);
  });

  it('takes a paste only outside text editing while the field is enabled and has room', async () => {
    const wrapper = mountUpload();
    const insertEntries = jest.fn();
    pond(wrapper).insertEntries = insertEntries;
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    const paste = (target: HTMLElement, files: File[] = [file]) => {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { files } });
      document.body.appendChild(target);
      target.dispatchEvent(event);
      target.remove();

      return event.defaultPrevented;
    };
    const element = () => document.createElement('div');

    expect(paste(element())).toBe(true);
    expect(insertEntries).toHaveBeenLastCalledWith([file]);

    expect(paste(element(), [])).toBe(false);
    expect(paste(document.createElement('textarea'))).toBe(false);
    expect(paste(document.createElement('input'))).toBe(false);

    await changeEntries(wrapper, entry('a'));
    expect(paste(element())).toBe(false);
    expect(insertEntries).toHaveBeenCalledTimes(1);
  });

  it('gives one pasted photo to every enabled field once', () => {
    const fields = [mountUpload(), mountUpload({ allowMultiple: true }), mountUpload({ disabled: true })];
    const inserts = fields.map((wrapper) => {
      const insertEntries = jest.fn();
      pond(wrapper).insertEntries = insertEntries;

      return insertEntries;
    });
    const event = new Event('paste', { bubbles: true });
    Object.defineProperty(event, 'clipboardData', { value: { files: [new File(['x'], 'photo.jpg')] } });

    document.body.dispatchEvent(event);

    expect(inserts.map((insert) => insert.mock.calls.length)).toEqual([1, 1, 0]);
  });

  it('registers each field for dropped files under its own ID', async () => {
    const first = mountUpload({ allowMultiple: true, maxFiles: 3, initialItems: [saved] });
    const second = mountUpload({ allowMultiple: true });
    const [[, firstData], [, secondData]] = mockStore.commit.mock.calls;

    expect(firstData).toMatchObject({ hasUploadedFiles: true, availableForUploadFilesCount: 2 });
    expect(secondData).toMatchObject({ hasUploadedFiles: false, availableForUploadFilesCount: 20 });
    expect(firstData.uid).not.toBe(secondData.uid);

    first.destroy();
    expect(mockStore.commit).toHaveBeenLastCalledWith('ui/unregisterUploader', firstData.uid);
  });
});

describe('artwork upload direct drop', () => {
  it('takes a drop on a full field, warns and keeps it from the page', async () => {
    const wrapper = mountUpload({ initialItems: [saved] });
    const insertEntries = jest.fn();
    pond(wrapper).insertEntries = insertEntries;
    document.body.appendChild(wrapper.element);
    const pageDrop = jest.fn();
    window.addEventListener('drop', pageDrop);
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files: [new File(['x'], 'photo.jpg')] } });

    pond(wrapper).dispatchEvent(event);
    await settle();
    window.removeEventListener('drop', pageDrop);

    expect(event.defaultPrevented).toBe(true);
    expect(pageDrop).not.toHaveBeenCalled();
    expect(insertEntries).not.toHaveBeenCalled();
    expect(wrapper.find('._error-text').classes()).toContain('-active');
    wrapper.element.remove();
  });
});

describe('artwork upload order history responsive contract', () => {
  const source = readFileSync(join(__dirname, 'm-artwork-upload.vue'), 'utf8');
  const scopedStyle = (source.match(/<style lang="scss" scoped>([\s\S]*?)<\/style>/) || [])[1] || '';
  const containerStyle = (source.match(/<style lang="scss">([\s\S]*?)<\/style>/) || [])[1] || '';
  const appearance = scopedStyle.slice(scopedStyle.indexOf('&.-appearance-order-history {'));

  it('sizes columns and the browse band from the uploader width, not the viewport', () => {
    expect(appearance).toMatch(/container:\s*artwork-upload\s*\/\s*inline-size/);
    expect(appearance).not.toMatch(/@media/);
    expect(containerStyle).toMatch(/@container artwork-upload \(max-width: 26rem\)/);
    expect(containerStyle).not.toMatch(/@media/);
  });

  it('lets the narrow container rule override only variables that the scoped styles declare and read', () => {
    const properties = (containerStyle.match(/--[a-z-]+(?=:)/g) || []);
    expect(new Set(properties)).toEqual(new Set([
      '--artwork-upload-columns',
      '--artwork-upload-rows',
      '--artwork-upload-label-band'
    ]));
    for (const property of properties) {
      expect(scopedStyle).toContain(`${property}:`);
      expect(scopedStyle).toContain(`var(${property})`);
    }
  });

  it('reserves no blank height or margin for the empty warning, only while it is shown', () => {
    const warning = appearance.slice(appearance.indexOf('._error-text'));
    expect(warning).not.toMatch(/min-height|min-block-size|height:/);
    expect(warning).toMatch(/margin-top:\s*0;/);
    expect(warning).toMatch(/&\.-active\s*\{[^}]*margin-top:\s*var\(--spacer-xs\)/);
  });

  it('applies the narrow rule only to the opt-in appearance', () => {
    expect(containerStyle).toContain('.m-artwork-upload.-appearance-order-history ._uploader');
  });
});
