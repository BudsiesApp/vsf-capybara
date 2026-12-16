import { expect, test } from '../../fixtures/gift-card-product-page';

test('validates the amount and personalization fields and moves keyboard focus to the recipient', async ({ giftCardProductPage: card }) => {
  await card.chooseAmount(0);
  await card.customAmount.blur();
  await expect(card.customAmount).toHaveAttribute('aria-invalid', 'true');
  await card.chooseAmount(50);
  await card.next.press('Enter');
  await expect(card.recipient).toBeFocused();
  await card.addToCartButton.click();
  for (const field of [card.recipient, card.email, card.sender]) {
    await expect(field.locator('xpath=ancestor::div[contains(@class,"_form-field")]').getByText(/required/i)).toBeVisible();
  }
  await card.email.fill('invalid-email');
  await card.addToCartButton.click();
  await expect(card.email.locator('xpath=ancestor::div[contains(@class,"_form-field")]').getByText('Recipient email is not valid.')).toBeVisible();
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

test('updates the live preview and preserves personalization when changing the amount', async ({ giftCardProductPage: card }) => {
  await card.fillFormData(100);
  await expect(card.preview).toContainText('$100.00');
  await card.page.getByRole('button', { name: /Back to step 1/ }).click();
  await card.chooseAmount(400);
  await card.next.click();
  for (const text of ['$400.00', 'Test Recipient', 'Test Sender', 'Test Message']) {
    await expect(card.preview).toContainText(text);
  }
});

test('carries the chosen product to the cart', async ({ cartPage, giftCardProductPage: card }) => {
  await card.chooseProduct('Pet Pillows');
  await card.next.click();
  await card.recipient.fill('Test Recipient');
  await card.email.fill('recipient@example.com');
  await card.sender.fill('Test Sender');
  await card.addToCartButton.click();
  await cartPage.waitPageToBeVisible();
  const item = cartPage.getCartItemByProductName(card.PRODUCT_NAME);
  await expect(item).toBeVisible();
  await expect(item).toContainText('Pet Pillow');
});
