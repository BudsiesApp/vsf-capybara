import { expect, Locator, Page } from '@playwright/test';

export class GiftCardProductPage {
  public readonly PRODUCT_NAME = 'Gift Card';
  public readonly addToCartButton: Locator;
  public readonly recipient: Locator;
  public readonly email: Locator;
  public readonly sender: Locator;
  public readonly message: Locator;
  public readonly preview: Locator;
  public readonly customAmount: Locator;
  public readonly next: Locator;

  public constructor (public page: Page) {
    const form = page.locator('.gift-card-constructor');
    this.customAmount = form.locator('#constructor-custom-amount');
    this.next = form.locator('[data-next]:visible, ._mobile-bar button:visible');
    this.recipient = form.locator('#constructor-recipient');
    this.email = form.locator('#constructor-email');
    this.sender = form.locator('#constructor-sender');
    this.message = form.locator('#constructor-message');
    this.preview = form.locator('._preview .constructor-preview');
    this.addToCartButton = form.locator('[data-submit]:visible, ._mobile-bar button:visible');
  }

  public async goto (): Promise<void> {
    await this.page.goto('/giftcards/');
    await expect(this.next).toBeVisible();
  }

  public async chooseProduct (name: string): Promise<void> {
    await this.page.locator('.constructor-selection ._product-option', { hasText: name }).first().click();
  }

  public async chooseAmount (amount: number): Promise<void> {
    const preset = [50, 100, 150].includes(amount);
    await this.page.getByRole('button', { name: preset ? `$${amount}` : 'Other amount', exact: true }).click();
    if (!preset) await this.customAmount.fill(String(amount));
  }

  public async fillFormData (amount = 100): Promise<void> {
    await this.chooseAmount(amount);
    await this.next.click();
    await this.recipient.fill('Test Recipient');
    await this.email.fill('recipient@example.com');
    await this.sender.fill('Test Sender');
    await this.message.fill('Test Message');
  }
}
