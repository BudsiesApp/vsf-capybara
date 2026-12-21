import { expect, test } from '../../fixtures/gift-card-product-page';

test('validates the names, the amount and the address, and moves keyboard focus to the recipient', async ({ giftCardProductPage: card }) => {
  await card.next.press('Enter');
  await expect(card.recipient).toBeFocused();
  await card.fillNames();
  await card.next.click();
  await card.chooseAmount(0);
  await card.customAmount.blur();
  await expect(card.customAmount).toHaveAttribute('aria-invalid', 'true');
  await expect(card.next).toBeDisabled();
  await card.chooseAmount(50);
  await card.next.click();
  await card.sendToRecipient();
  await card.addToCartButton.click();
  await expect(card.email.locator('xpath=ancestor::div[contains(@class,"_form-field")]').getByText(/required/i)).toBeVisible();
  await card.email.fill('invalid-email');
  await card.addToCartButton.click();
  await expect(card.page.getByText(/not valid|correct email address/i).first()).toBeVisible();
});

for (const amount of [100, 400]) {
  test(`adds a ${amount === 100 ? 'preset' : 'custom'} $${amount} gift card to the cart`, async ({ cartPage, giftCardProductPage: card }) => {
    await card.fillFormData(amount);
    await card.addToCartButton.click();
    await cartPage.waitPageToBeVisible();
    const item = cartPage.getCartItemByProductName(card.PRODUCT_NAME);
    await expect(item).toBeVisible();
    await cartPage.expectCartItemRegularPriceToBe(item, `$${amount}`);
  });
}

test('updates the card value and preserves personalization when changing the amount', async ({ giftCardProductPage: card }) => {
  await card.fillFormData(100);
  await expect(card.preview).toContainText('$100.00');
  await card.stepButton(2).click();
  await card.chooseAmount(400);
  await card.next.click();
  for (const text of ['$400.00', 'For Test Recipient']) {
    await expect(card.preview).toContainText(text);
  }
  await card.stepButton(1).click();
  await expect(card.recipient).toHaveValue('Test Recipient');
  await expect(card.sender).toHaveValue('Test Sender');
  await expect(card.message).toHaveValue('Test Message');
});

test('sends the card to the buyer by default', async ({ cartPage, giftCardProductPage: card }) => {
  await card.fillFormData(100, 'buyer');
  await expect(card.form.locator('input[name=constructor-route][value=self]')).toBeChecked();
  await card.addToCartButton.click();
  await cartPage.waitPageToBeVisible();
  const item = cartPage.getCartItemByProductName(card.PRODUCT_NAME);
  await expect(item).toContainText('Test Recipient');
  await expect(item).toContainText('buyer@example.com');
});

test('carries the chosen product to the cart', async ({ cartPage, giftCardProductPage: card }) => {
  await card.fillNames();
  await card.next.click();
  const product = await card.chooseFirstProduct();
  await card.next.click();
  await card.buyerEmail.fill('buyer@example.com');
  await card.addToCartButton.click();
  await cartPage.waitPageToBeVisible();
  const item = cartPage.getCartItemByProductName(card.PRODUCT_NAME);
  await expect(item).toBeVisible();
  await expect(item).toContainText(product);
});

test('opens one printing guide from every step and returns focus when it closes', async ({ giftCardProductPage: card }) => {
  const link = card.form.locator('[data-print-guide]:visible');
  const guide = card.page.locator('.constructor-print-guide');
  const checkGuide = async () => {
    await expect(link).toHaveCount(1);
    await link.focus();
    await link.press('Enter');
    await expect(guide).toContainText('high-resolution 4 × 6 PNG');
    await expect(guide.locator('a[target=_blank]')).toHaveCount(4);
    await card.page.keyboard.press('Escape');
    await expect(guide).toBeHidden();
    await expect(link).toBeFocused();
  };
  await checkGuide();
  await card.fillNames();
  await card.next.click();
  await checkGuide();
  await card.chooseAmount(100);
  await card.next.click();
  await checkGuide();
  await card.sendToRecipient();
  await checkGuide();
});

test('enlarges the card, zooms and returns focus and typed text when it closes', async ({ giftCardProductPage: card }) => {
  await card.fillNames();
  const larger = card.form.locator('[data-view-larger]');
  await larger.focus();
  await larger.press('Enter');
  const zoom = card.page.locator('.constructor-card-zoom ._zoom-body');
  await expect(zoom).toBeVisible();
  await zoom.getByRole('button', { name: 'Zoom in' }).click();
  await expect(zoom.locator('output')).toHaveText('150%');
  await card.page.keyboard.press('Escape');
  await expect(zoom).toBeHidden();
  await expect(larger).toBeFocused();
  await expect(card.message).toHaveValue('Test Message');
});
