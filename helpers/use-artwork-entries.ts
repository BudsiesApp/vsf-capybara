import { nextTick, onBeforeUnmount, Ref, ref, shallowRef, watch } from 'vue';
import type { FilePondElement, FilePondEntry } from 'filepond';

import { Item } from 'src/modules/file-storage';
import { CustomerImage } from 'src/modules/shared';

import { getResourceUrl } from './artwork-upload/get-resource-url';
import { getStatuses } from './artwork-upload/get-statuses';

function getStorageId (entry: FilePondEntry): string | undefined {
  return entry.state?.value || undefined;
}

function isPending (entry: FilePondEntry): boolean {
  return !getStorageId(entry) && !getStatuses(entry).some(({ type }) => type === 'error');
}

function toFile (file: File | Blob): File {
  if (file instanceof File) {
    return file;
  }

  const extension = file.type.split('/').pop()?.replace('jpeg', 'jpg');

  return new File([file], `image.${extension}`, { type: file.type });
}

interface ArtworkEntriesOptions {
  element: Ref<FilePondElement | null>,
  initialItems: () => CustomerImage[],
  isDisabled: () => boolean,
  emit: (event: string, payload: unknown) => void,
  onLastEntryRemoved: () => void
}

export function useArtworkEntries (
  { element, initialItems, isDisabled, emit, onLastEntryRemoved }: ArtworkEntriesOptions
) {
  function getInitialSources () {
    return initialItems().map((item) => ({ src: item.url, state: { value: item.id, load: true } }));
  }

  // Only the initial binding: later selections are assigned to the element directly.
  const sources = getInitialSources();
  const entries = shallowRef(sources as unknown as FilePondEntry[]);
  const isBusy = ref(false);

  let storedIds = new Set<string>();
  const uploadedIds = new Set<string>();

  const queue: (() => void)[] = [];
  let isDelivering = false;

  function updateBusy (): void {
    isBusy.value = queue.length > 0 || entries.value.some(isPending);
  }

  // One event per tick: the form value has to reach the parent's props before the next change to it.
  async function deliver (event: () => void): Promise<void> {
    queue.push(event);

    if (isDelivering) {
      return;
    }

    isDelivering = true;

    while (queue.length) {
      queue.shift()?.();
      await nextTick();
      updateBusy();
    }

    isDelivering = false;
  }

  function onStored (item: Item): void {
    uploadedIds.add(item.id);
    emit('file-added', item);
  }

  function onEntriesChange ({ detail }: CustomEvent<FilePondEntry[]>): void {
    const ids = new Set(detail.map(getStorageId).filter((id): id is string => !!id));
    const removedIds = [...storedIds].filter((id) => !ids.has(id));
    const isLastRemoved = entries.value.length > 0 && detail.length === 0;

    storedIds = ids;
    entries.value = detail;

    for (const id of removedIds) {
      void deliver(() => emit('file-removed', id));
    }

    for (const id of ids) {
      if (uploadedIds.delete(id)) {
        void deliver(() => emit('file-processed', id));
      }
    }

    updateBusy();

    if (isLastRemoved) {
      onLastEntryRemoved();
    }
  }

  // Replaces the selection without reporting the replaced entries as removed.
  function initFiles (): void {
    storedIds = new Set();
    uploadedIds.clear();
    const list = getInitialSources() as unknown as FilePondEntry[];
    entries.value = list;

    if (element.value) {
      element.value.entries = list;
    }

    updateBusy();
  }

  function uploadFiles (files: (File | Blob)[]): void {
    if (isDisabled()) {
      return;
    }

    element.value?.insertEntries(files.map(toFile) as unknown as FilePondEntry[]);
  }

  function getFiles (): { serverId?: string }[] {
    return entries.value.map((entry) => ({ serverId: getStorageId(entry) }));
  }

  watch(isBusy, (value) => emit('is-busy-changed', value));

  // FilePond revokes a preview URL only when its entry is removed, not when the field goes away.
  onBeforeUnmount(() => {
    for (const entry of entries.value) {
      const url = getResourceUrl(entry);

      if (url) {
        URL.revokeObjectURL(url);
      }
    }
  });

  // An empty value is either a reset from the form or the echo of the customer's last removal.
  watch(initialItems, (items) => {
    if (!items.length && storedIds.size) {
      initFiles();
    }
  });

  return {
    entries,
    getFiles,
    initFiles,
    onEntriesChange,
    onStored,
    sources,
    uploadFiles
  };
}
