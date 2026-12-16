import { expect, Locator, Page } from '@playwright/test';

const MOBILE_MAX_WIDTH = 1024;

export class GiftCardProductPage {
  private readonly form: Locator;
  public readonly PRODUCT_NAME = 'Gift Card';
  public readonly recipient: Locator;
  public readonly email: Locator;
  public readonly sender: Locator;
  public readonly message: Locator;
  public readonly preview: Locator;
  public readonly customAmount: Locator;

  public constructor (public page: Page) {
    const form = page.locator('.gift-card-constructor');
    this.customAmount = form.locator('#constructor-custom-amount');
    this.form = form;
    this.recipient = form.locator('#constructor-recipient');
    this.email = form.locator('#constructor-email');
    this.sender = form.locator('#constructor-sender');
    this.message = form.locator('#constructor-message');
    this.preview = form.locator('._preview .constructor-preview');
  }

  // Below the desktop breakpoint (1024px) the in-page and the fixed-bar actions are both visible, so each viewport names one.
  private get mobile (): boolean {
    return (this.page.viewportSize()?.width ?? 1280) < MOBILE_MAX_WIDTH;
  }

  public get next (): Locator {
    return this.mobile ? this.form.locator('._mobile-bar button') : this.form.locator('[data-next]');
  }

  public get addToCartButton (): Locator {
    return this.mobile ? this.form.locator('._mobile-bar button') : this.form.locator('[data-submit]');
  }

  public async goto (): Promise<void> {
    await this.page.goto('/giftcards/');
    await this.dismissCookieNotification();
    await expect(this.next).toBeVisible();
  }

  // A first visit shows the sitewide cookie notice over the fixed mobile bar, which keeps that priority.
  private async dismissCookieNotification (): Promise<void> {
    const notice = this.page.locator('.m-cookie-notification');
    if (await notice.waitFor({ state: 'visible', timeout: 3000 }).then(() => true, () => false)) {
      await notice.locator('.cookie__icon').click();
      await expect(notice).toBeHidden();
    }
  }

  public async chooseProduct (name: string): Promise<void> {
    await this.page.locator('.constructor-selection ._product-option', { hasText: name }).first().click();
    // Next only advances once the price is known; until then the mobile bar's Next just scrolls.
    await expect(this.form.locator('._value-amount')).not.toHaveText('—');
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
