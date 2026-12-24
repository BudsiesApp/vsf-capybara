import { expect, test } from '../../fixtures/gift-card-product-page';
import type { GiftCardProductPage } from '../../page-model/product/gift-card-product';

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
  await expect(item).toContainText('buyer@example.com');
});

test.describe('keyboard navigation between steps on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // The card preview comes before the form, so Tab passes it first; the step's own controls must follow.
  async function tabInto (card: GiftCardProductPage, container: string): Promise<void> {
    for (let presses = 0; presses < 12; presses++) {
      await card.page.keyboard.press('Tab');
      if (await card.form.locator(`${container} :focus`).count()) return;
    }
    throw new Error(`Tab did not reach ${container}`);
  }

  test('moves focus to the new step heading after Next, so Tab continues into its controls', async ({ giftCardProductPage: card }) => {
    const heading = card.form.locator('._step-title h1');
    await card.fillNames();
    await card.next.focus();
    await card.next.press('Enter');
    await expect(heading).toBeFocused();
    await tabInto(card, '.constructor-selection');

    await card.chooseAmount(50);
    await card.next.focus();
    await card.next.press('Enter');
    await expect(heading).toBeFocused();
    await tabInto(card, '.constructor-fields');
  });
});
