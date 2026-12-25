import { expect, Locator, Page } from '@playwright/test';

export class GiftCardProductPage {
  public readonly form: Locator;
  public readonly PRODUCT_NAME = 'Gift Card';
  public readonly ADD_TO_CART_API_RESOURCE = '/api/cart/update';
  public readonly recipient: Locator;
  public readonly email: Locator;
  public readonly buyerEmail: Locator;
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
    this.buyerEmail = form.locator('#constructor-buyer-email');
    this.sender = form.locator('#constructor-sender');
    this.message = form.locator('#constructor-message');
    this.preview = form.locator('.constructor-preview-panel');
  }

  // The step's one visible primary action: Personalize has its own button on desktop, Amount uses the bar,
  // and below the desktop breakpoint (1024px) the bar holds it on every step.
  public get next (): Locator {
    return this.form.locator('[data-next]:visible, [data-bar-action]:visible');
  }

  public get addToCartButton (): Locator {
    return this.form.locator('[data-submit]:visible, [data-bar-action]:visible');
  }

  public stepButton (step: 1 | 2 | 3): Locator {
    return this.form.locator(`._step-button[data-step="${step}"]`);
  }

  // The cart has the card only after the server confirms it, so a page load before that drops the add
  public async addToCartAndVerifyResponse (): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      response => response.url().includes(this.ADD_TO_CART_API_RESOURCE) && response.status() === 200
    );

    await this.addToCartButton.click();

    const response = await responsePromise;
    expect(response.ok()).toBeTruthy();
  }

  public async goto (): Promise<void> {
    await this.page.goto('/giftcards/');
    await this.dismissCookieNotification();
    await expect(this.recipient).toBeVisible();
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

  /** Chooses the store's first product and returns its name. */
  public async chooseFirstProduct (): Promise<string> {
    const name = (await this.page.locator('.constructor-selection ._product-option ._product-name').first().innerText()).trim();
    await this.chooseProduct(name);
    return name;
  }

  public async chooseAmount (amount: number): Promise<void> {
    const preset = [50, 100, 150].includes(amount);
    await this.page.getByRole('button', { name: preset ? `$${amount}` : 'Other amount', exact: true }).click();
    if (!preset) await this.customAmount.fill(String(amount));
  }

  /** The routes are styled option cards, so the label is clicked rather than the hidden radio. */
  public async sendToRecipient (): Promise<void> {
    await this.form.locator('label:has(input[name=constructor-route][value=direct])').click();
    await expect(this.form.locator('input[name=constructor-route][value=direct]')).toBeChecked();
  }

  public async fillNames (): Promise<void> {
    await this.recipient.fill('Test Recipient');
    await this.sender.fill('Test Sender');
    await this.message.fill('Test Message');
  }

  /** Completes Personalize, Amount and Delivery's destination, leaving the card ready to add to the cart. */
  public async fillFormData (amount = 100, sendTo: 'buyer' | 'recipient' = 'recipient'): Promise<void> {
    await this.fillNames();
    await this.next.click();
    await this.chooseAmount(amount);
    await this.next.click();
    if (sendTo === 'recipient') {
      await this.sendToRecipient();
      await this.email.fill('recipient@example.com');
    } else {
      await this.buyerEmail.fill('buyer@example.com');
    }
  }
}
