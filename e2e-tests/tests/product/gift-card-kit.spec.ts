import { expect, test } from '../../fixtures/gift-card-product-page';

// The Creativity Kit promotion belongs to the Budsies page only: in season it sits below the whole form and
// the action bar, whatever the step.
const inSeason = new Date('2026-12-01T17:00:00Z');
const outOfSeason = new Date('2026-12-20T17:00:00Z');

test.describe('Creativity Kit', () => {
  test('stays below the form and the bar on every step, with the bar stopping before it', async ({ giftCardProductPage: card, page }) => {
    await page.clock.setFixedTime(inSeason);
    await card.goto();
    const kit = page.locator('._kit');
    const below = async () => {
      await expect(kit).toHaveCount(1);
      await kit.scrollIntoViewIfNeeded();
      // The bar shows on desktop only on Amount, so it is compared when present.
      const visibleBar = page.locator('.gift-card-constructor ._bar:visible');
      const bar = (await visibleBar.count()) ? await visibleBar.boundingBox() : null;
      const layout = await page.locator('.gift-card-constructor ._constructor ._layout').boundingBox();
      const promotion = await kit.boundingBox();
      if (!layout || !promotion) throw new Error('The form and the kit must both be on the page');
      expect(promotion.y).toBeGreaterThanOrEqual(layout.y + layout.height);
      if (bar) expect(promotion.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
      await expect(kit.locator('a')).toHaveAttribute('href', '/gift-box/');
      await expect(kit.locator('img')).toBeVisible();
    };
    await below();
    await card.fillNames();
    await card.next.click();
    await below();
    await card.chooseAmount(100);
    await card.next.click();
    await below();
    await card.stepButton(1).click();
    await below();
  });

  test('is absent out of season', async ({ giftCardProductPage: card, page }) => {
    await page.clock.setFixedTime(outOfSeason);
    await card.goto();
    await expect(page.locator('._kit')).toHaveCount(0);
  });
});
