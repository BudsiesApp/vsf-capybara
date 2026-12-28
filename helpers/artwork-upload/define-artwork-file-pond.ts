import Vue from 'vue';
import { defineFilePond } from 'filepond';
import { locale } from 'filepond/locales/en-gb.js';

import { createTile, icons, texts } from './tile';

Vue.config.ignoredElements = [...Vue.config.ignoredElements, 'file-pond'];

let isDefined = false;

// Registers <file-pond> once. Browser only, and before Vue assigns the element's properties.
export function defineArtworkFilePond (): void {
  if (isDefined) {
    return;
  }

  isDefined = true;

  defineFilePond({
    locale: { ...locale, ...texts },
    // The browser's type decides when there is one: a JPEG may be named .jfif or .jpe.
    FileExtensionValidator: { shouldValidate: async (entry) => !(entry as { file?: File | null }).file?.type },
    // Without `drag: false` a swipe over a tile moves or removes it.
    EntryListView: { template: createTile(), assets: icons, drag: false }
  });
}
