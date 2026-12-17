import { expect, test } from '@playwright/test';

test.use({ userAgent: 'GorbunovStudio BotAssistant', viewport: { width: 1280, height: 900 } });
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'detected_country', value: 'US', url: baseURL as string }]);
});

test('keeps the gift form styled when navigating from the landing page', async ({ page }) => {
  await page.goto('/design-a-budsie-gift/');
  const documentRequests: string[] = [];
  page.on('request', request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documentRequests.push(request.url());
  });
  await page.getByRole('link', { name: 'Personalize Your Gift' }).first().click();
  await expect(page).toHaveURL(/\/p\/budsieDigitalGiftVoucher\/$/);
  const form = page.locator('#personalize');
  await expect(form).toBeVisible();
  await expect(form).toHaveCSS('max-width', '960px');
  await expect(form.locator('form')).toHaveCSS('display', 'grid');
  expect(documentRequests).toEqual([]);
  await page.goBack();
  await expect(page.getByRole('heading', { name: /Most Creative Holiday Gift/ })).toBeVisible();
});

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test(`shows the landing offer and story at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/design-a-budsie-gift/');
    const mobile = viewport.width < 768;
    await expect(page.locator('.seasonal-banner')).toHaveCSS('background-image', /hero-deco-mobile/);
    await expect(page.locator('.seasonal-banner')).toHaveCSS('height', mobile ? '88px' : '144px');
    await expect(page.locator('.offer-layout')).toHaveCSS('padding-top', mobile ? '20px' : '32px');
    await expect(page.locator('.facts')).toHaveCSS('row-gap', mobile ? '8px' : '12px');
    await expect(page.locator('.details')).toHaveCSS('row-gap', mobile ? '24px' : '32px');
    await expect(page.locator('.offer').first()).toHaveCSS('row-gap', mobile ? '16px' : '20px');
    await expect(page.locator('.offer').last()).toHaveCSS('row-gap', mobile ? '16px' : '20px');
    await expect(page.locator('.gallery ._thumbnails')).toHaveCSS('margin-top', mobile ? '8px' : '12px');
    const gallery = await page.locator('.gallery').boundingBox();
    const offer = await page.locator('.offer-layout').boundingBox();
    if (mobile) expect(gallery.width).toBeCloseTo(offer.width, 0);
    else expect(gallery.x + gallery.width).toBeLessThan((await page.locator('.details').boundingBox()).x);
    await expect(page.locator('.story-heading')).toHaveCSS('margin-top', mobile ? '40px' : '64px');
    const offers = page.locator('.offer');
    await expect(offers.nth(0).locator('.amount')).toHaveText(await offers.nth(1).locator('.amount').innerText());
    await page.locator('._thumbnails .swiper-slide').nth(1).click();
    await expect(page.locator('._stage img[alt="The Budsies Character Creator"]:visible').first()).toBeVisible();
    await page.getByRole('button', { name: 'Watch video' }).click();
    await expect(page.locator('dialog[open] video')).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'When will the Budsie arrive?' }).click();
    await expect(page.getByText(/once a parent or guardian approves the design/i).first()).toBeVisible();
    await page.getByRole('link', { name: 'Reviews for Budsies made from drawings' }).click();
    await expect(page).toHaveURL(/#reviews$/);
    await page.getByRole('link', { name: 'Personalize Your Gift' }).last().click();
    await expect(page).toHaveURL(/\/p\/budsieDigitalGiftVoucher\/$/);
  });
}

test('resizes the standalone Christmas header without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1580, height: 900 });
  await page.goto('/design-a-budsie-gift/');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.seasonal-banner')).toHaveCSS('height', '88px');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const gallery = await page.locator('.gallery').boundingBox();
  expect(gallery.width).toBeCloseTo(358, 0);
});

test('keeps the banner name above the decorations on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/design-a-budsie-gift/');
  const name = page.locator('.banner-content p');
  await expect(name).toHaveText('Design-a-Budsie Gift');
  await expect(name).toHaveCSS('z-index', '1');
});

for (const width of [1200, 1580, 2000]) {
  test(`keeps the illustrated product banner complete at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/p/budsieDigitalGiftVoucher/');
    const banner = page.locator('.gift-header');
    await expect(banner).toHaveCSS('background-image', /hero-deco-desktop/);
    const bounds = await banner.boundingBox();
    expect(bounds.height).toBeGreaterThanOrEqual(Math.min(width, 1440) * 573 / 2880 + 15);
    await expect(banner.locator('h1')).toBeVisible();
  });
}

test('opens the story separately without losing an unfinished gift', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/p/budsieDigitalGiftVoucher/');
  await page.locator('#gift-child-1').fill('Mia');
  await page.locator('#gift-recipient').fill('Sam');
  await page.locator('#gift-message').fill('Hello!');
  await page.getByText('Pick another date', { exact: true }).click();
  await expect(page.locator('input[type="date"]')).toBeVisible();
  await expect(page.locator('input[type="date"]')).toHaveAttribute('min', /\d{4}-\d{2}-\d{2}/);
  const total = await page.locator('.sticky b').innerText();
  const storyPage = context.waitForEvent('page');
  await page.getByRole('link', { name: /See how it works/ }).click();
  const story = await storyPage;
  await expect(story).toHaveURL(/#how-it-works$/);
  await expect(story.getByRole('heading', { name: 'How it works' })).toBeVisible();
  const top = await story.locator('.story-heading').evaluate(element => element.getBoundingClientRect().top);
  const headerBottom = await story.locator('.o-header').evaluate(element => element.getBoundingClientRect().bottom);
  expect(top).toBeGreaterThanOrEqual(headerBottom);
  await expect(page.locator('#gift-child-1')).toHaveValue('Mia');
  await expect(page.locator('#gift-recipient')).toHaveValue('Sam');
  await expect(page.locator('.preview')).toContainText('Mia');
  await expect(page.locator('.sticky b')).toHaveText(total);
  await expect(page.locator('.sticky button')).toBeVisible();
  await story.close();
});

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test(`plays the wrapped gift without losing the form at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/p/budsieDigitalGiftVoucher/');
    await expect(page.locator('.gift-header')).toHaveCSS('background-image', /hero-deco-/);
    await expect(page.locator('.gift-header h1')).toBeVisible();
    await expect(page.locator('#personalize')).toBeVisible();
    await page.locator('#gift-recipient').fill('Sam');
    const country = page.locator('.fields .pair .m-multiselect').first();
    await country.click();
    await country.locator('.multiselect__option').getByText('United Kingdom', { exact: true }).click();
    const cart = page.locator('button[aria-label^="Open Cart"]:visible');
    const cartLabel = await cart.getAttribute('aria-label');
    const trigger = page.locator('.preview .reveal');
    await trigger.focus();
    await page.keyboard.press('Enter');
    const video = page.locator('.preview dialog[open] video');
    await expect(video).toBeVisible();
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => !element.paused)).toBe(true);
    await page.locator('.preview .close-video').click();
    await expect(video).toBeHidden();
    await expect(page.locator('.preview video')).toHaveJSProperty('paused', true);
    await expect(page.locator('#gift-recipient')).toHaveValue('Sam');
    await expect(country).toContainText('United Kingdom');
    await expect(cart).toHaveAttribute('aria-label', cartLabel);
    await expect(page.locator('#personalize [aria-invalid="true"]')).toHaveCount(0);
    await expect(page).toHaveURL(/\/p\/budsieDigitalGiftVoucher\/$/);
    await page.locator('#gift-child-1').fill('Mia');
    await expect(page.locator('.preview .letter')).toContainText('Mia');
    await expect(trigger).toHaveCount(0);
  });
}

test('matches the landing US total and itemizes the destination charges', async ({ page }) => {
  await page.goto('/design-a-budsie-gift/');
  const usTotal = await page.locator('.offer .amount strong').first().innerText();
  const basePrice = await page.locator('.offer .base-price').first().innerText();
  await page.getByRole('link', { name: 'Personalize Your Gift' }).first().click();
  await expect(page.locator('.summary [aria-live]')).toHaveText(usTotal);
  const country = page.locator('.fields .pair .m-multiselect').first();
  const prices: number[] = [];
  for (const destination of ['United States', 'United Kingdom', 'Australia', 'Other International']) {
    await country.click();
    await country.locator('.multiselect__option').getByText(destination, { exact: true }).click();
    const value = await page.locator('.unit-price span').last().innerText();
    expect(basePrice).toContain(value);
    const rows = await page.locator('.summary .row > span:last-child').allInnerTexts();
    const subtotal = rows.filter(text => text.includes('$')).reduce((sum, text) => sum + Number(text.replace(/[^\d.]/g, '')), 0);
    prices.push(subtotal);
    await expect(page.locator('.fields')).not.toContainText(value);
    await expect(page.locator('.summary [aria-live]')).toHaveText(`$${subtotal.toFixed(2)}`);
    await expect(page.locator('.fields').getByText('For deliveries outside the US, import fees or VAT may apply.')).toHaveCount(destination === 'United States' ? 0 : 1);
  }
  await page.getByRole('button', { name: /Increase quantity/ }).click();
  const expected = `$${(prices[3] * 2).toFixed(2)}`;
  await expect(page.locator('.summary [aria-live]')).toHaveText(expected);
  await expect(page.locator('.sticky b')).toHaveText(expected);
});

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test(`validates the ${viewport.width < 768 ? 'sticky' : 'regular'} purchase action`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/p/budsieDigitalGiftVoucher/');
    const action = viewport.width < 768 ? page.locator('.sticky button') : page.locator('.summary button[type="submit"]');
    await expect(action).toBeVisible();
    await action.click();
    await expect(page.locator('#gift-child-1')).toHaveAttribute('aria-invalid', 'true');
    await expect(page).toHaveURL(/\/p\/budsieDigitalGiftVoucher\/$/);
  });
}
