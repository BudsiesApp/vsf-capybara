import type { FilePondEntry } from 'filepond';

interface Status {
  type: string,
  code: string,
  subcode?: string
}

// Each FilePond extension keeps its own status on an entry.
export function getStatuses (entry: FilePondEntry): Status[] {
  return Object.values(entry.extensionState ?? {})
    .map((state) => (state as { status?: Status }).status)
    .filter((status): status is Status => !!status);
}
