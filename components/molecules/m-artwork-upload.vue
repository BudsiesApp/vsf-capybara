<template>
  <div
    class="m-artwork-upload _drop-zone"
    :class="[classes, { '-drag-hover': isDragHover }]"
    :style="reservedRowsStyle"
    @dragover.capture="onDragOver"
    @drop.capture="onDrop"
  >
    <div
      class="_dropzone-overlay"
      @dragleave.capture="onDragLeave"
    />

    <slot />

    <div class="_upload-block">
      <file-pond
        ref="pond"
        class="_uploader"
        :class="{ '-has-files': entries.length, '-full': isFull }"
        :accept="acceptedFiles"
        max-size="20MB"
        form="m-artwork-upload-detached"
        nodrop
        noattribution
        :disabled="disabled"
        :inert="disabled"
        :max-files="limit"
        :extensions.prop="extensions"
        :entries.prop="sources"
        @entrieschange="onEntriesChange"
      >
        <div v-if="!isFull" class="_label">
          <div class="_label-text">
            {{ isOrderHistoryAppearance ? $t('Drag + Drop photos or') : 'Drag + Drop or' }}
            <button
              ref="browseButton"
              type="button"
              class="_select"
              data-browse
              :disabled="disabled"
              :aria-describedby="ariaDescribedby"
              :aria-invalid="ariaInvalid"
              :aria-labelledby="ariaLabelledby"
            >
              {{ isOrderHistoryAppearance ? $t('Select Photos') : 'Select File' }}
            </button>
          </div>
        </div>
      </file-pond>

      <!-- The inert field hides its tiles from screen readers. -->
      <span v-if="disabled && entries.length" class="sr-only">
        {{ entries.length === 1 ? $t('1 photo selected') : $t('{count} photos selected', {count: entries.length}) }}
      </span>

      <div
        class="_error-text"
        :class="{ '-active': isMaxFilesLimitWarningShow }"
        :aria-live="isOrderHistoryAppearance ? 'polite' : undefined"
        v-if="isMaxFilesLimitWarningShow || isOrderHistoryAppearance"
      >
        <template v-if="isMaxFilesLimitWarningShow">
          {{ $t('You can only upload {count} files', {count: maxFiles}) }}
        </template>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, nextTick, PropType, ref } from 'vue';
import type { FilePondElement } from 'filepond';
import { FileSizeValidator, ObjectURLResource } from 'filepond/extensions';
import { useStore } from '@vue-storefront/core/application-services';

import { CustomerImage } from 'src/modules/shared';
import { FileProcessingRepositoryFactory, Item } from 'src/modules/file-storage';

import getCurrentThemeClass from 'theme/helpers/get-current-theme-class';
import { useArtworkDropZone } from 'theme/helpers/use-artwork-drop-zone';
import { useArtworkEntries } from 'theme/helpers/use-artwork-entries';
import { ArtworkStore } from 'theme/helpers/artwork-upload/artwork-store.extension';
import { ConvertToJpeg } from 'theme/helpers/artwork-upload/convert-to-jpeg';
import { defineArtworkFilePond } from 'theme/helpers/artwork-upload/define-artwork-file-pond';
import { ACCEPTED_FILES } from 'theme/helpers/artwork-upload/file-type';

// Layout reserve only: the number of tiles the opt-in appearance keeps room for, never an upload limit.
const RESERVED_TILES_COUNT = 3;
const MOBILE_COLUMNS_COUNT = 2;
export default defineComponent({
  name: 'MArtworkUpload',
  props: {
    productId: {
      type: String,
      required: true
    },
    uploadUrl: {
      type: String,
      required: true
    },
    allowMultiple: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    initialItems: {
      type: Array as PropType<CustomerImage[]>,
      default: () => []
    },
    maxFiles: {
      type: Number as PropType<number | null>,
      default: null
    },
    ariaDescribedby: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    ariaInvalid: {
      type: String as PropType<'true' | 'false' | undefined>,
      default: undefined
    },
    ariaLabelledby: {
      type: String as PropType<string | undefined>,
      default: undefined
    },
    appearance: {
      type: String as PropType<'order-history' | undefined>,
      default: undefined
    }
  },
  setup (props, { emit }) {
    const applicationStore = useStore();
    const repositoryFactory = inject<FileProcessingRepositoryFactory>('FileProcessingRepositoryFactory') as FileProcessingRepositoryFactory;
    const repository = repositoryFactory.create(props.uploadUrl);

    const pond = ref<FilePondElement | null>(null);
    const browseButton = ref<HTMLButtonElement | null>(null);

    const limit = computed<number | null>(() => props.allowMultiple ? props.maxFiles || null : 1);

    async function focusBrowseButton (): Promise<void> {
      await nextTick();
      browseButton.value?.focus();
    }

    const artworkEntries = useArtworkEntries({
      element: pond,
      initialItems: () => props.initialItems,
      isDisabled: () => props.disabled,
      emit,
      onLastEntryRemoved: focusBrowseButton
    });

    const dropZone = useArtworkDropZone({
      filesCount: computed(() => artworkEntries.entries.value.length),
      limit,
      isDisabled: () => props.disabled,
      uploadFiles: artworkEntries.uploadFiles
    });

    function upload (file: File, onProgress: (event: ProgressEvent) => void): Promise<Item> {
      return applicationStore.dispatch('ui/uploadArtwork', {
        repository,
        file,
        productId: props.productId,
        onProgress
      });
    }

    // Not reactive: the element keeps the extensions it was given.
    const extensions = [
      FileSizeValidator,
      ObjectURLResource,
      ConvertToJpeg,
      [ArtworkStore, { upload, onStored: artworkEntries.onStored }]
    ];

    const isOrderHistoryAppearance = computed<boolean>(() => props.appearance === 'order-history');

    const classes = computed<string[]>(() => {
      const result = [getCurrentThemeClass()];

      if (props.allowMultiple) {
        result.push('-multiple-items');
      }

      if (isOrderHistoryAppearance.value) {
        result.push('-appearance-order-history');
      }

      return result;
    });

    const reservedRowsStyle = computed<Record<string, number> | undefined>(() => {
      if (!isOrderHistoryAppearance.value) {
        return undefined;
      }

      const reservedTilesCount = Math.min(props.maxFiles || RESERVED_TILES_COUNT, RESERVED_TILES_COUNT);

      return {
        '--artwork-upload-reserved-rows': Math.ceil(reservedTilesCount / RESERVED_TILES_COUNT),
        '--artwork-upload-reserved-rows-mobile': Math.ceil(reservedTilesCount / MOBILE_COLUMNS_COUNT)
      };
    });

    return {
      ...artworkEntries,
      ...dropZone,
      acceptedFiles: ACCEPTED_FILES,
      browseButton,
      classes,
      extensions,
      isOrderHistoryAppearance,
      limit,
      pond,
      reservedRowsStyle
    };
  },
  beforeMount () {
    defineArtworkFilePond();
  }
});
</script>

<style lang="scss" scoped>
@import "~@storefront-ui/shared/styles/components/atoms/SfButton";
@import "theme/css/components/atoms/SfButton";

$item-gap: 0.5em;

.m-artwork-upload {
  &._drop-zone {
    position: relative;

    ._dropzone-overlay {
      bottom: -0.6em;
      display: none;
      left: -0.6em;
      outline: 2px dashed;
      position: absolute;
      right: -0.6em;
      top: -0.6em;
      z-index: 1;
    }

    &.-drag-hover {
      ._dropzone-overlay {
        display: block;
      }
    }
  }

  ._label {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 100%;
    min-height: 4.75rem;
    // FilePond puts its own margins around custom content.
    margin: 0.75em 0 -1em;
    color: #4f4f4f;
    font: 400 1rem/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    text-align: center;
    text-rendering: optimizeLegibility;
  }

  ._label-text {
    padding: 0.5em;
  }

  ._select {
    @extend .sf-button;
    @extend .color-secondary;
    --button-font-size: var(--font-xs);
    --button-display: inline;

    margin-left: 1em;
    text-rendering: inherit;

    // Only the whole label fades when the field is disabled.
    &:disabled {
      --button-background: var(--c-white);
      --button-color: var(--c-primary);
    }
  }

  ._uploader {
    --default-padding: 0px;

    display: block;
    margin: 0;
    font: 450 1rem/normal -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    text-rendering: optimizeLegibility;

    &:disabled {
      filter: none;

      ._label {
        opacity: 0.5;
      }
    }

    // FilePond veils the photos of a disabled field.
    &:disabled::part(entry-list-element) {
      --entry-overlay-color: transparent;
    }

    &::part(source-description-element) {
      display: none;
    }

    &::part(frame-element) {
      --border-radius: 0.5em;
    }

    &::part(entry-list-element) {
      --entry-padding: 0.5625em;
      --entry-color: #fff;
      --entry-background-color: #64605e;
      --entry-border: 0;
      --entry-border-radius: 0.5em;
      --entry-min-height: 2.75em;
      --entry-shadow: 0 0.0625em 0.125em -0.0625em rgb(0 0 0 / 0.25);
      --font-size-xs: 0.625em;
    }

    &.-has-files::part(entry-list-element) {
      margin: 1em;
    }

    &::part(entry-list) {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: $item-gap;
      align-items: start;
      font-weight: 450;
    }

    // Tile states
    &::part(is-uploading) {
      --tile-info-start: 0.5625em;
    }

    &::part(is-complete) {
      --tile-shade-opacity: 0.25;
      --tile-info-start: 0.5625em;
    }

    &::part(is-failed) {
      --tile-shade-opacity: 0.25;
    }

    &::part(is-invalid) {
      --tile-error-end: 0.625em;
      // Leaves the file size readable beside the long list of types.
      --tile-error-reserve: 3.5em;
    }

    // Safari 17 ignores the photo's height in a tile that is a query container. FilePond (5.0.8) needs
    // the container only for video controls.
    &::part(entry) {
      container-type: normal;
    }

    // Tile content
    &::part(entry-info) {
      visibility: var(--tile-info-visibility, visible);
      min-width: 0;
      padding-bottom: 0;
      padding-left: var(--tile-info-start, 0);
      line-height: 1.14;
    }

    // FilePond picks a round or a square progress ring once, from this radius, before the styles of
    // the button itself apply in Firefox and Safari.
    &::part(entry-store-state) {
      --entry-border-radius: 99em;
    }

    &::part(entry-button),
    &::part(entry-button-pile) {
      --btn-size: 1.625em;
      --btn-icon-size: 1.625em;
      --btn-border-radius: 99em;
      --btn-background-color: rgb(0 0 0 / 0.5);
      --progress-stroke: 2;
      --track-color: transparent;
    }

    // The element is inert while disabled, so its tile buttons only have to look disabled.
    &:disabled::part(entry-button) {
      --btn-background-color: rgb(0 0 0 / 0.25);
      color: rgb(255 255 255 / 0.5);
    }

    &::part(entry-button):not(:disabled):hover,
    &::part(entry-button):focus-visible {
      background-color: transparent;
      box-shadow: 0 0 0 0.125em rgb(255 255 255 / 0.9);
      outline: none;
    }

    &::part(tile-error) {
      box-sizing: border-box;
      grid-row: 1;
      grid-column: var(--tile-error-columns, 2);
      justify-self: var(--tile-error-align, end);
      max-width: calc(100% - var(--tile-error-reserve, 0px));
      padding: var(--entry-padding) var(--tile-error-end, 1px) 0 0.5em;
      overflow: hidden;
      line-height: 1.14;
      text-align: var(--tile-error-align, right);
      white-space: nowrap;
      pointer-events: none;
    }

    &::part(tile-error-main) {
      font-size: 0.75em;
    }

    &::part(tile-error-sub) {
      margin-top: 1px;
      font-size: 0.625em;
      opacity: 0.5;
    }

    &::part(tile-photo) {
      position: relative;
      display: grid;
      grid-row: 1 / -1;
      grid-column: 1 / -1;
      z-index: -1;
      min-height: 2.75em;
      overflow: hidden;
      border-radius: 0.45em;
      background: #222;
    }

    &::part(tile-image) {
      grid-area: 1 / 1;
      place-self: center;
      max-width: 100%;
      max-height: 256px;
    }

    &::part(tile-shade),
    &::part(tile-tint) {
      position: absolute;
      inset: 0 0 auto;
      // 40% of the tile's width. Safari 17 narrows the shade to fit max-height without min-width.
      min-width: 100%;
      aspect-ratio: 5 / 2;
      max-height: 7rem;
      mask: radial-gradient(115% 115% at 50% 125%, transparent 50%, rgb(0 0 0 / 0.04) 56%, rgb(0 0 0 / 0.15) 63%, rgb(0 0 0 / 0.31) 69%, rgb(0 0 0 / 0.5) 75%, rgb(0 0 0 / 0.69) 81%, rgb(0 0 0 / 0.85) 88%, rgb(0 0 0 / 0.96) 94%, #000 100%);
    }

    &::part(tile-shade) {
      background: rgb(40 40 40 / 0.85);
      mix-blend-mode: multiply;
      opacity: var(--tile-shade-opacity, 1);
    }

    &::part(tile-tint) {
      background: var(--tile-tint, transparent);
    }
  }

  &.-multiple-items ._uploader {
    &.-has-files::part(entry-list-element) {
      margin: 0 $item-gap 1em;
    }

    &::part(entry-list) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  // A full field has no label above its tiles to space them from the frame.
  &.-multiple-items:not(.-appearance-order-history) ._uploader.-has-files.-full::part(entry-list-element) {
    margin-top: 1em;
  }

  // Three tiles in a row are too narrow for both the file name and the error. Order History lays
  // out a single-photo field the same way.
  &.-multiple-items ._uploader,
  &.-appearance-order-history ._uploader {
    &::part(is-failed),
    &::part(is-invalid) {
      --tile-info-visibility: hidden;
      --tile-error-columns: 2 / -1;
      --tile-error-reserve: 0px;
      --tile-error-align: start;
    }
  }

  ._error-text {
    font-size: var(--font-sm);
    margin-top: var(--spacer-sm);
    color: var(--c-danger-variant);
  }

  // Brand colours of the frame and of the tile states.
  &.-skin-bulkorders,
  &.-skin-petsies {
    ._uploader {
      &::part(frame-element) {
        --border: 1px solid #dadad9;
        --background-color: #fafafa;
      }

      &::part(is-complete) {
        --entry-background-color: var(--c-text);
        --tile-tint: var(--c-text);
      }

      &::part(is-failed) {
        --entry-background-color: var(--c-danger-variant);
        --tile-tint: #c44e47;
      }

      &::part(is-invalid) {
        --entry-background-color: #c44e47;
      }
    }
  }

  // Opt-in (`appearance="order-history"`): a bordered upload stage that keeps room for the
  // browse label plus one row of three tiles (two rows of two on small screens), so 0..3 photos
  // do not move the controls below. More photos grow the stage.
  &.-appearance-order-history {
    --artwork-upload-columns: 3;
    --artwork-upload-rows: var(--artwork-upload-reserved-rows, 1);
    --artwork-upload-gap: 0.5rem;
    --artwork-upload-label-band: 4.75rem;
    --artwork-upload-stage-border: 2px;
    --artwork-upload-stage-inner-width: calc(
      100cqw - 2 * (var(--artwork-upload-gap) + var(--artwork-upload-stage-border))
    );

    container: artwork-upload / inline-size;

    ._uploader {
      box-sizing: border-box;
      padding: var(--artwork-upload-gap);
      border: var(--artwork-upload-stage-border) dashed var(--c-divider);
      background-color: var(--c-white);
      // Stage padding and border, the browse label, the tile rows, and the list's bottom margin (1rem)
      // less the tile margins it replaces (one gap), plus a small rounding allowance.
      min-block-size: calc(
        2 * (var(--artwork-upload-gap) + var(--artwork-upload-stage-border)) +
        var(--artwork-upload-label-band) +
        var(--artwork-upload-rows) * var(--artwork-upload-stage-inner-width) / var(--artwork-upload-columns) +
        1.25rem - var(--artwork-upload-gap)
      );

      &:focus-within {
        border-color: var(--c-primary);
      }

      &::part(frame-element) {
        display: none;
      }

      &.-has-files::part(entry-list-element) {
        margin: 0 calc(var(--artwork-upload-gap) / 2) 1em;
      }

      &::part(entry-list) {
        grid-template-columns: repeat(var(--artwork-upload-columns), minmax(0, 1fr));
      }

      &::part(tile-photo) {
        aspect-ratio: 1;
      }

      // A rejected file has no photo to hold the tile's square.
      &::part(is-invalid) {
        --tile-aspect-ratio: 1;
      }

      &::part(entry) {
        aspect-ratio: var(--tile-aspect-ratio, auto);
        align-content: start;
      }

      // The whole photo stays visible in the square tile.
      &::part(tile-image) {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        max-height: none;
        object-fit: contain;
      }
    }

    &.-drag-hover ._uploader {
      border-color: var(--c-primary);
    }

    ._select {
      --button-display: inline-block;

      margin: 0.25em 0 0.25em 0.5em;
    }

    // Kept in the DOM as a live region, but takes no space until the warning is shown.
    ._error-text {
      margin-top: 0;

      &.-active {
        margin-top: var(--spacer-xs);
      }
    }
  }
}
</style>

<!-- The scoped style plugin does not rewrite @container rules, so this only overrides custom properties. -->
<style lang="scss">
// Narrow uploader (by its own width, not the viewport): two columns, and a taller browse band
// because the label wraps onto two lines.
@container artwork-upload (max-width: 26rem) {
  .m-artwork-upload.-appearance-order-history ._uploader {
    --artwork-upload-columns: 2;
    --artwork-upload-rows: var(--artwork-upload-reserved-rows-mobile, 2);
    --artwork-upload-label-band: 6rem;
  }
}
</style>
