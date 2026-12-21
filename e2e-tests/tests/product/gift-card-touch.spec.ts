import type { Page } from '@playwright/test';
import { expect, test } from '../../fixtures/gift-card-product-page';

// This emulates iOS in Chromium: the iPhone platform string makes the modal's body-scroll-lock take its iOS branch, and
// CDP touch input drives real swipes. It does not replace a check on a physical iPhone.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'platform', { get: () => 'iPhone' });
  });
});

async function swipe (page: Page, x: number, fromY: number, toY: number): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: fromY }] });
  const steps = 8;
  for (let step = 1; step <= steps; step++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: fromY + ((toY - fromY) * step) / steps }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function swipeInside (page: Page, selector: string, direction: 'up' | 'down'): Promise<void> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} is not on the page`);
  const x = box.x + box.width / 2;
  const [from, to] = direction === 'up' ? [box.y + box.height - 40, box.y + 40] : [box.y + 40, box.y + box.height - 40];
  await swipe(page, x, from, to);
}

const scrollTop = (page: Page, selector: string) => page.locator(selector).evaluate(element => element.scrollTop);

async function expectFullScreen (page: Page, dialog: string): Promise<void> {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('The test has no viewport');
  const edges = { x: 0, y: 0, width: viewport.width, height: viewport.height };
  await expect.poll(() => page.locator(`${dialog} .sf-modal__container`).boundingBox()).toEqual(edges);
  const content = await page.locator(`${dialog} .sf-modal__content`).boundingBox();
  expect(content).toMatchObject({ x: 0, width: viewport.width });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

async function expectCloses (page: Page, dialog: string): Promise<void> {
  await page.locator(`${dialog} [aria-label="close"]`).click();
  await expect(page.locator(`${dialog} .sf-modal__container`)).toHaveCount(0);
}

test('pans the zoomed card vertically by touch', async ({ giftCardProductPage: card, page }) => {
  expect(await page.evaluate(() => navigator.platform)).toBe('iPhone');
  await card.form.locator('[data-view-larger]:visible').first().click();
  for (let step = 0; step < 6; step++) await page.getByRole('button', { name: 'Zoom in' }).click();
  const pane = '.constructor-card-zoom ._pane';
  await swipeInside(page, pane, 'up');
  await expect.poll(() => scrollTop(page, pane)).toBeGreaterThan(100);
  await swipeInside(page, pane, 'down');
  await expect.poll(() => scrollTop(page, pane)).toBe(0);
});

test('fills the phone screen with the enlarged card and closes it', async ({ giftCardProductPage: card, page }) => {
  await card.form.locator('[data-view-larger]:visible').first().click();
  await expectFullScreen(page, '.constructor-card-zoom');
  await expectCloses(page, '.constructor-card-zoom');
});

test('scrolls the printing guide to its last link by touch', async ({ giftCardProductPage: card, page }) => {
  await card.form.locator('[data-print-guide]:visible').first().click();
  const guide = '.constructor-print-guide .sf-modal__content';
  await expectFullScreen(page, '.constructor-print-guide');
  await swipeInside(page, guide, 'up');
  await swipeInside(page, guide, 'up');
  await expect.poll(() => scrollTop(page, guide)).toBeGreaterThan(100);
  const last = page.locator('.constructor-print-guide a').last();
  await expect(last).toBeInViewport();
  await expectCloses(page, '.constructor-print-guide');
});
