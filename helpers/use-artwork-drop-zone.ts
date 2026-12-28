import { computed, onBeforeUnmount, onMounted, Ref, ref, watch } from 'vue';
import { useStore } from '@vue-storefront/core/application-services';
import EventBus from '@vue-storefront/core/compatibility/plugins/event-bus';

import { FilesUploaderEvents } from 'theme/interfaces/files-uploader-events';

const MAX_FILES_LIMIT_WARNING_SHOW_TIME = 3000;
const UNLIMITED_FIELD_ALLOCATION = 20;

const TEXT_FIELDS = 'textarea, input:not([type]), input[type="text"], input[type="email"], input[type="search"], input[type="tel"], input[type="url"], input[type="password"], input[type="number"]';

let lastUploaderId = 0;

function isTextEditing (target: EventTarget | undefined): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || target.matches(TEXT_FIELDS));
}

interface ArtworkDropZoneOptions {
  filesCount: Ref<number>,
  limit: Ref<number | null>,
  isDisabled: () => boolean,
  uploadFiles: (files: File[]) => void
}

export function useArtworkDropZone (
  { filesCount, limit, isDisabled, uploadFiles }: ArtworkDropZoneOptions
) {
  const applicationStore = useStore();
  const uid = ++lastUploaderId;
  const isDragHover = ref(false);
  const isMaxFilesLimitWarningShow = ref(false);
  let warningTimeout: number | undefined;

  const isFull = computed<boolean>(() => !!limit.value && filesCount.value >= limit.value);
  const availableForUploadFilesCount = computed<number>(() => {
    if (isDisabled() || isFull.value) {
      return 0;
    }

    return limit.value ? limit.value - filesCount.value : UNLIMITED_FIELD_ALLOCATION;
  });
  const uploaderData = computed(() => ({
    hasUploadedFiles: filesCount.value > 0,
    availableForUploadFilesCount: availableForUploadFilesCount.value
  }));

  function showMaxFilesLimitWarning (): void {
    window.clearTimeout(warningTimeout);
    isMaxFilesLimitWarningShow.value = true;
    warningTimeout = window.setTimeout(() => {
      isMaxFilesLimitWarningShow.value = false;
    }, MAX_FILES_LIMIT_WARNING_SHOW_TIME);
  }

  function onDragOver (event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    isDragHover.value = !isDisabled() && !isFull.value;
  }

  function onDragLeave (event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    isDragHover.value = false;
  }

  function onDrop (event: DragEvent): void {
    onDragLeave(event);

    const files = Array.from(event.dataTransfer?.files || []);

    // A dragged text or preview image carries no files.
    if (!files.length || isDisabled()) {
      return;
    }

    if (isFull.value) {
      showMaxFilesLimitWarning();
      return;
    }

    uploadFiles(files);
  }

  // Not FilePond's ClipboardSource: in WebKit, 5.0.8 never finishes loading a pasted in-memory image.
  function onPaste (event: ClipboardEvent): void {
    const files = Array.from(event.clipboardData?.files || []);

    if (!files.length || !availableForUploadFilesCount.value || isTextEditing(event.composedPath()[0])) {
      return;
    }

    event.preventDefault();
    uploadFiles(files);
  }

  function onMaxFilesCountReached (data: { uid: number }): void {
    if (data.uid === uid) {
      showMaxFilesLimitWarning();
    }
  }

  function onFilesToUploadAdded (data: { uid: number, filesToUpload: File[] }): void {
    if (data.uid === uid) {
      uploadFiles(data.filesToUpload);
    }
  }

  onMounted(() => {
    document.addEventListener('paste', onPaste);
    applicationStore.commit('ui/registerUploader', { uid, ...uploaderData.value });
    EventBus.$on(FilesUploaderEvents.FILES_UPLOADER_MAX_FILES_COUNT_REACHED, onMaxFilesCountReached);
    EventBus.$on(FilesUploaderEvents.FILES_UPLOADER_FILES_TO_UPLOAD_ADDED, onFilesToUploadAdded);
  });

  onBeforeUnmount(() => {
    document.removeEventListener('paste', onPaste);
    window.clearTimeout(warningTimeout);
    applicationStore.commit('ui/unregisterUploader', uid);
    EventBus.$off(FilesUploaderEvents.FILES_UPLOADER_MAX_FILES_COUNT_REACHED, onMaxFilesCountReached);
    EventBus.$off(FilesUploaderEvents.FILES_UPLOADER_FILES_TO_UPLOAD_ADDED, onFilesToUploadAdded);
  });

  watch(uploaderData, (dataForUpdate) => {
    applicationStore.commit('ui/updateUploaderData', { uid, dataForUpdate });
  });

  return {
    isDragHover,
    isFull,
    isMaxFilesLimitWarningShow,
    onDragLeave,
    onDragOver,
    onDrop
  };
}
