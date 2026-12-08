import { getBulkSampleQuotePath } from './get-bulk-sample-quote-path.function';

describe('getBulkSampleQuotePath', () => {
  it.each([
    ['CustomBulkSample_bundle', '/quote/'],
    ['pillowBulkSample_bundle', '/pillow-quote/'],
    ['keychainBulkSample_bundle', '/keychain-quote/'],
    ['keychainPlushBulkSample_bundle', '/plush-keychain-quote/'],
    ['keychainAcrylicBulkSample_bundle', '/acrylic-keychain-quote/'],
    ['unknown_sku', '/quote/']
  ])('maps %s to %s', (sku, expectedPath) => {
    expect(getBulkSampleQuotePath(sku)).toBe(expectedPath);
  });
});
