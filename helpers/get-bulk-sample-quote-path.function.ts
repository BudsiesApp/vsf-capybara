const quotePathBySampleSku: Record<string, string> = {
  pillowBulkSample_bundle: '/pillow-quote/',
  keychainBulkSample_bundle: '/keychain-quote/',
  keychainPlushBulkSample_bundle: '/plush-keychain-quote/',
  keychainAcrylicBulkSample_bundle: '/acrylic-keychain-quote/'
};

const defaultQuotePath = '/quote/';

export function getBulkSampleQuotePath (productSku: string): string {
  return quotePathBySampleSku[productSku] ?? defaultQuotePath;
}
