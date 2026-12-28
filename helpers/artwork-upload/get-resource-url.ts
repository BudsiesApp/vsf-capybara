import type { FilePondEntry } from 'filepond';

// The object URL that ObjectURLResource made for the entry's file.
export function getResourceUrl (entry: FilePondEntry): string | undefined {
  return (entry.extensionState?.ObjectURLResource as { value?: string } | undefined)?.value;
}
