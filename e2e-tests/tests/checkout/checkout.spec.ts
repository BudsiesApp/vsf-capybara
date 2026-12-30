import { BrowserContext, Page, mergeTests } from '@playwright/test';

import { test as checkoutTest, expect } from '../../fixtures/checkout-page';
import { test as plushSampleTest } from '../../fixtures/plush-sample-page';
import { test as simpleProductTest } from '../../fixtures/simple-product-page';
import { test as giftCardTest } from '../../fixtures/gift-card-product-page';
import { getRandomEmail } from '../../helpers/get-random-email';
import { AddressData, CheckoutPage, COUNTRY_WITH_STATES_DEFAULT_STATE, COUNTRY_WITH_STATES_LIST, COUNTRY_WITH_STATES_LIST_CODE } from '../../page-model/cart/checkout';
import { CartPage } from '../../page-model/cart/cart';
import { GiftCardProductPage } from '../../page-model/product/gift-card-product';
import { SimpleProductPage } from '../../page-model/product/simple-product';

const test = mergeTests(checkoutTest, plushSampleTest, simpleProductTest, giftCardTest);
const simpleProductUrl = '/p/voice-recorder/';

const FIRST_NAME = 'First name';
const LAST_NAME = 'Last name';

const FEDEX_SHIPPING_COUNTRY_CODE = 'AR';
const FEDEX_SHIPPING_COUNTRY_LABEL = 'Argentina';
const FEDEX_LABEL = 'Fedex';
const fedexAvailableAddress: AddressData = {
  firstName: FIRST_NAME,
  lastName: LAST_NAME,
  address: 'Street name, 256, 4',
  country: FEDEX_SHIPPING_COUNTRY_LABEL,
  countryId: FEDEX_SHIPPING_COUNTRY_CODE,
  state: '',
  regionId: null,
  city: 'Buenos Aires',
  zipCode: 'C1420',
  phoneNumber: '+548752887012'
};

const USPS_SHIPPING_COUNTRY_CODE = 'US';
const USPS_SHIPPING_COUNTRY_LABEL = 'United States';
const USPS_SHIPPING_STATE_LABEL = 'Georgia';
const USPS_LABEL = 'USPS or local equivalent';
const uspsAvailableAddress: AddressData = {
  firstName: FIRST_NAME,
  lastName: LAST_NAME,
  address: '15 Bridge Creek Rd',
  country: USPS_SHIPPING_COUNTRY_LABEL,
  countryId: USPS_SHIPPING_COUNTRY_CODE,
  state: USPS_SHIPPING_STATE_LABEL,
  regionId: 19,
  city: 'Tiger',
  zipCode: '30576',
  phoneNumber: '+17472920712'
};

const billingAddress: AddressData = {
  firstName: `Billing ${FIRST_NAME}`,
  lastName: `Billing ${LAST_NAME}`,
  address: '201 Wall St',
  country: COUNTRY_WITH_STATES_LIST,
  countryId: COUNTRY_WITH_STATES_LIST_CODE,
  state: COUNTRY_WITH_STATES_DEFAULT_STATE,
  regionId: 19,
  city: 'Rincon',
  zipCode: '31326-9752',
  phoneNumber: '+17472920712'
}

const COUNTRY_WITHOUT_SHIPPING_METHODS = 'Curaçao';

test('personal details form has correct validation', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.waitToBeVisible();

  await checkoutPage.personalDetailsStep.expectCorrectValidation();
});

test('shipping address form has correct validation', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails(FIRST_NAME, LAST_NAME);

  const shippingStepAddressForm = checkoutPage.shippingStep.addressForm;
  await shippingStepAddressForm.firstNameFormField.expectToHaveValue(FIRST_NAME);
  await shippingStepAddressForm.lastNameFormField.expectToHaveValue(LAST_NAME);
  await shippingStepAddressForm.countrySelectorFormField.expectOptionToBeSelected('United States');

  await expect(shippingStepAddressForm.stateSelectorFormField.formField).toBeVisible();
  await expect(shippingStepAddressForm.stateInputFormField.formField).toBeHidden();
  await checkoutPage.shippingStep.continueToPaymentButton.click();

  await shippingStepAddressForm.expectCorrectValidation();
});

test('billing address form has correct validation', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();

  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.fillShippingAddress();

  await checkoutPage.billingStep.useShippingAddressCheckbox.click();
  await checkoutPage.billingStep.goToReviewButton.click();
  await checkoutPage.billingStep.addressForm.expectCorrectValidation();
});

test('order can be placed', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  test.setTimeout(60_000);

  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();

  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.fillShippingAddress();
  await checkoutPage.fillBillingAddress();
  await checkoutPage.selectPaymentMethodAndPlaceOrder();
});

test.skip('order can be placed and user account created', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  test.setTimeout(60_000);

  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();

  const email = getRandomEmail();
  await checkoutPage.personalDetailsStep.fillPersonalDetails(undefined, undefined, email);

  await checkoutPage.fillShippingAddress();
  await checkoutPage.fillBillingAddress();
  await checkoutPage.selectPaymentMethodAndPlaceOrder(true);
  await expect(cartPage.page.locator('._header .a-account-icon .sf-header__icon--is-active')).toBeVisible();
});

test.describe('gift card checkout', () => {
test.skip(true, 'Bulk Orders does not offer gift cards');
test('shipping step is hidden if cart contains only virtual gift card', async ({ giftCardProductPage, checkoutPage }) => {
  await giftCardProductPage.goto();
  await giftCardProductPage.fillFormData();
  await giftCardProductPage.addToCartButton.click();

  await checkoutPage.goto();

  await checkoutPage.personalDetailsStep.waitToBeVisible();
  await checkoutPage.expectStepToBeHidden(checkoutPage.stepsName.shipping);
});

test('shipping step is visible if cart contains virtual gift card and other product', async ({ giftCardProductPage, page, cartPage, checkoutPage, simpleProductPage }) => {
  await giftCardProductPage.goto();
  await giftCardProductPage.fillFormData();
  await giftCardProductPage.addToCartAndVerifyResponse();

  await page.goto(simpleProductUrl);
  await simpleProductPage.waitPageToBeVisible();
  await simpleProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();
  await checkoutPage.expectStepToBeVisible(checkoutPage.stepsName.shipping);
});

async function addPhysicalProductAndOpenCart ({ page, simpleProductPage, cartPage }: {
  page: Page,
  simpleProductPage: SimpleProductPage,
  cartPage: CartPage
}): Promise<string> {
  await page.goto(simpleProductUrl);
  await simpleProductPage.waitPageToBeVisible();
  await simpleProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await expect(cartPage.cartItems).toHaveCount(1);
  return cartPage.getCartItemProductName(cartPage.cartItems.first());
}

async function replacePhysicalCartWithGiftCardInNewTab (context: BrowserContext, physicalName: string): Promise<string> {
  const secondPage = await context.newPage();
  const secondCart = new CartPage(secondPage);
  const giftCard = new GiftCardProductPage(secondPage);
  await secondCart.goto();
  await expect(secondCart.cartItems).toHaveCount(1);

  await giftCard.goto();
  await giftCard.fillFormData();
  await giftCard.addToCartAndVerifyResponse();
  await secondCart.goto();
  await expect(secondCart.cartItems).toHaveCount(2);
  const deletion = secondCart.waitForDeleteResponse();
  await secondCart.removeCartItem(secondCart.getCartItemByProductName(physicalName));
  await deletion;
  await expect(secondCart.cartItems).toHaveCount(1);
  await secondPage.close();

  return giftCard.PRODUCT_NAME;
}

async function expectVirtualCartCheckoutOnContact (page: Page, checkoutPage: CheckoutPage, giftCardName: string) {
  const checkoutTitles = page.locator('.checkout__aside .o-order-content .product-title');
  await expect(checkoutTitles).toHaveText([giftCardName]);
  await checkoutPage.expectStepToBeHidden(checkoutPage.stepsName.shipping);
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.personalDetails);
  await expect(page).toHaveURL(/#personalDetails$/);
}

test('checkout URL identifies Contact on entry and the cart drops the step hash after reload', async ({ page, cartPage, checkoutPage, simpleProductPage }) => {
  await addPhysicalProductAndOpenCart({ page, simpleProductPage, cartPage });
  await checkoutPage.goto();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.personalDetails);
  await expect(page).toHaveURL(/\/checkout\/onepage\/#personalDetails$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/checkout\/cart\/$/);

  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.shipping);
  await expect(page).toHaveURL(/#shipping$/);

  await page.reload();
  await expect(cartPage.cartItems).toHaveCount(1);
  await expect(page).toHaveURL(/\/checkout\/cart\/$/);
});

test('checkout returns to Contact when another tab replaces a physical cart with a virtual gift card', async ({ page, context, cartPage, checkoutPage, simpleProductPage }) => {
  const physicalName = await addPhysicalProductAndOpenCart({ page, simpleProductPage, cartPage });
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.shipping);

  const giftCardName = await replacePhysicalCartWithGiftCardInNewTab(context, physicalName);

  await expectVirtualCartCheckoutOnContact(page, checkoutPage, giftCardName);
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.billing);
});

test('checkout keeps Contact active when browser Back restores an unavailable Shipping step', async ({ page, context, cartPage, checkoutPage, simpleProductPage }) => {
  const physicalName = await addPhysicalProductAndOpenCart({ page, simpleProductPage, cartPage });
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.shipping);
  await expect(page).toHaveURL(/#shipping$/);

  const giftCardName = await replacePhysicalCartWithGiftCardInNewTab(context, physicalName);
  await expectVirtualCartCheckoutOnContact(page, checkoutPage, giftCardName);

  await page.goBack();

  await expectVirtualCartCheckoutOnContact(page, checkoutPage, giftCardName);
  await expect(checkoutPage.personalDetailsStep.continueButton).toBeVisible();
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.billing);
});

test('checkout keeps its query string and stays open when cart virtuality changes in another tab', async ({ page, context, cartPage, checkoutPage, simpleProductPage }) => {
  const physicalName = await addPhysicalProductAndOpenCart({ page, simpleProductPage, cartPage });

  const checkoutUrl = '/checkout/onepage/?utm_source=review#personalDetails';
  await page.evaluate((url) => {
    window.history.pushState({}, '', url);
    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  }, checkoutUrl);
  await checkoutPage.personalDetailsStep.waitToBeVisible();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.personalDetails);

  const documentRequests: string[] = [];
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      documentRequests.push(request.url());
    }
  });

  const giftCardName = await replacePhysicalCartWithGiftCardInNewTab(context, physicalName);

  await expectVirtualCartCheckoutOnContact(page, checkoutPage, giftCardName);
  await expect(page).toHaveURL(/\/checkout\/onepage\/\?utm_source=review#personalDetails$/);
  expect(documentRequests).toEqual([]);
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.billing);
  await expect(page).toHaveURL(/\/checkout\/onepage\/\?utm_source=review#payment$/);
  expect(documentRequests).toEqual([]);
});

test('checkout returns to Contact when another tab adds a physical item to a virtual cart', async ({ page, context, cartPage, checkoutPage, giftCardProductPage }) => {
  await giftCardProductPage.goto();
  await giftCardProductPage.fillFormData();
  await giftCardProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await expect(cartPage.cartItems).toHaveCount(1);
  await checkoutPage.goto();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.personalDetails);
  // Gift card virtuality is known only after server cart sync
  await checkoutPage.expectStepToBeHidden(checkoutPage.stepsName.shipping);
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.billing);

  const secondPage = await context.newPage();
  const secondCart = new CartPage(secondPage);
  const secondSimpleProduct = new SimpleProductPage(secondPage);
  await secondCart.goto();
  await expect(secondCart.cartItems).toHaveCount(1);

  await secondPage.goto(simpleProductUrl);
  await secondSimpleProduct.waitPageToBeVisible();
  await secondPage.waitForTimeout(2000);
  await secondSimpleProduct.addToCartAndVerifyResponse();
  await secondCart.goto();
  await expect(secondCart.cartItems).toHaveCount(2);
  const physicalItem = secondCart.cartItems.filter({ hasNotText: giftCardProductPage.PRODUCT_NAME }).first();
  const physicalName = await secondCart.getCartItemProductName(physicalItem);

  const checkoutTitles = page.locator('.checkout__aside .o-order-content .product-title');
  await expect(checkoutTitles).toContainText([giftCardProductPage.PRODUCT_NAME, physicalName]);
  await checkoutPage.expectStepToBeVisible(checkoutPage.stepsName.shipping);
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.personalDetails);
  await expect(page).toHaveURL(/#personalDetails$/);

  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.shipping);
});

// Currently "Send physical" option is disabled
test.skip('shipping step is visible if cart contains only gift card with "Send physical" option enabled', async ({ giftCardProductPage, checkoutPage }) => {
  await giftCardProductPage.goto();
  await giftCardProductPage.fillFormData(undefined, undefined, undefined, true);
  await giftCardProductPage.addToCartButton.click();

  await checkoutPage.goto();
  await checkoutPage.expectStepToBeVisible(checkoutPage.stepsName.shipping);
});

test('Gift Cards payment is not available if cart contains Gift Card', async ({ giftCardProductPage, checkoutPage }) => {
  await giftCardProductPage.goto();
  await giftCardProductPage.fillFormData();
  await giftCardProductPage.addToCartButton.click();

  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails();
  await checkoutPage.fillBillingAddress(false);

  await checkoutPage.orderReviewStep.expectGiftCardPaymentToBeNotAvailable();
});

});

test('shipping address and shipping method are correct while placing order', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  test.slow();

  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails(
    uspsAvailableAddress.firstName,
    uspsAvailableAddress.lastName
  );

  await checkoutPage.shippingStep.addressForm.fillAddress(
    uspsAvailableAddress.address,
    uspsAvailableAddress.country,
    uspsAvailableAddress.state,
    uspsAvailableAddress.city,
    uspsAvailableAddress.zipCode,
    uspsAvailableAddress.phoneNumber
  );
  await expect(checkoutPage.shippingStep.continueToPaymentButton).toBeDisabled();
  await checkoutPage.shippingStep.expectShippingMethodToBeSelected(USPS_LABEL);
  await expect(checkoutPage.shippingStep.continueToPaymentButton).not.toBeDisabled();

  await checkoutPage.shippingStep.continueToPaymentButton.click();

  await checkoutPage.waitStepToBeActive('Billing address');

  await checkoutPage.billingStep.fillAddress(
    false,
    billingAddress.address,
    billingAddress.country,
    billingAddress.state,
    billingAddress.city,
    billingAddress.zipCode,
    billingAddress.phoneNumber
  );
  await checkoutPage.billingStep.addressForm.firstNameFormField.fill(billingAddress.firstName);
  await checkoutPage.billingStep.addressForm.lastNameFormField.fill(billingAddress.lastName);
  await checkoutPage.billingStep.goToReviewButton.click();

  const placeOrderRequestPromise = checkoutPage.waitForPlaceOrderRequest();
  await checkoutPage.selectPaymentMethodAndPlaceOrder();

  const placeOrderRequest = await placeOrderRequestPromise;
  const postData = JSON.parse(placeOrderRequest.postData());
  const addressInformation = postData.addressInformation;

  expect(addressInformation.shipping_carrier_code).toEqual('tablerate');
  const shippingAddress = addressInformation.shippingAddress;
  const payloadBillingAddress = addressInformation.billingAddress;

  checkoutPage.expectAddressInPlaceOrderPayloadToBeEqual(shippingAddress, uspsAvailableAddress);
  checkoutPage.expectAddressInPlaceOrderPayloadToBeEqual(payloadBillingAddress, billingAddress);
});

test('usps shipping method available and address data is correct while placing order', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  test.setTimeout(40_000);

  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails(
    uspsAvailableAddress.firstName,
    uspsAvailableAddress.lastName
  );

  await checkoutPage.shippingStep.addressForm.fillAddress(
    uspsAvailableAddress.address,
    uspsAvailableAddress.country,
    uspsAvailableAddress.state,
    uspsAvailableAddress.city,
    uspsAvailableAddress.zipCode,
    uspsAvailableAddress.phoneNumber
  );

  await checkoutPage.shippingStep.expectShippingMethodToBeSelected(USPS_LABEL);
  await checkoutPage.shippingStep.continueToPaymentButton.click();

  await checkoutPage.billingStep.fillAddress(true);
  await checkoutPage.billingStep.goToReviewButton.click();

  const placeOrderRequestPromise = checkoutPage.waitForPlaceOrderRequest();
  await checkoutPage.selectPaymentMethodAndPlaceOrder();

  const placeOrderRequest = await placeOrderRequestPromise;
  const postData = JSON.parse(placeOrderRequest.postData());

  const addressInformation = postData.addressInformation;
  const shippingAddress = addressInformation.shippingAddress;
  const payloadBillingAddress = addressInformation.billingAddress;

  expect(addressInformation.shipping_carrier_code).toEqual('tablerate');

  checkoutPage.expectAddressInPlaceOrderPayloadToBeEqual(shippingAddress, uspsAvailableAddress);
  checkoutPage.expectAddressInPlaceOrderPayloadToBeEqual(payloadBillingAddress, uspsAvailableAddress);
});

test('continue button is disabled if no shipping methods available', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails(
    uspsAvailableAddress.firstName,
    uspsAvailableAddress.lastName
  );

  await checkoutPage.shippingStep.addressForm.countrySelectorFormField.selectByOptionTitle(COUNTRY_WITHOUT_SHIPPING_METHODS);
  await checkoutPage.shippingStep.expectShippingMethodsCountToBe(0);
  await expect(checkoutPage.shippingStep.continueToPaymentButton).toBeDisabled();
});

test('billing address is correct after "use shipping address" option is selected', async ({ cartPage, checkoutPage, plushSamplePage }) => {
  test.slow();

  await plushSamplePage.goto();
  await plushSamplePage.fillRequiredFields();
  await plushSamplePage.customizableProductPage.addToCartAndVerifyResponse();

  await cartPage.goto();
  await checkoutPage.goto();
  await checkoutPage.personalDetailsStep.fillPersonalDetails(
    uspsAvailableAddress.firstName,
    uspsAvailableAddress.lastName
  );

  await checkoutPage.shippingStep.addressForm.fillAddress(
    uspsAvailableAddress.address,
    uspsAvailableAddress.country,
    uspsAvailableAddress.state,
    uspsAvailableAddress.city,
    uspsAvailableAddress.zipCode,
    uspsAvailableAddress.phoneNumber
  );
  await expect(checkoutPage.shippingStep.continueToPaymentButton).toBeDisabled();
  await checkoutPage.shippingStep.expectShippingMethodToBeSelected(USPS_LABEL);
  await expect(checkoutPage.shippingStep.continueToPaymentButton).not.toBeDisabled();

  await checkoutPage.shippingStep.continueToPaymentButton.click();

  await checkoutPage.billingStep.fillAddress(
    false,
    billingAddress.address,
    billingAddress.country,
    billingAddress.state,
    billingAddress.city,
    billingAddress.zipCode,
    billingAddress.phoneNumber
  );
  await checkoutPage.billingStep.addressForm.firstNameFormField.fill(billingAddress.firstName);
  await checkoutPage.billingStep.addressForm.lastNameFormField.fill(billingAddress.lastName);
  await checkoutPage.billingStep.goToReviewButton.click();

  await checkoutPage.waitStepToBeActive(checkoutPage.stepsName.orderReview);
  await checkoutPage.goToStepByName(checkoutPage.stepsName.billing);

  await checkoutPage.billingStep.useShippingAddress();
  await checkoutPage.billingStep.goToReviewButton.click();

  const placeOrderRequestPromise = checkoutPage.waitForPlaceOrderRequest();
  await checkoutPage.selectPaymentMethodAndPlaceOrder();

  const placeOrderRequest = await placeOrderRequestPromise;
  const postData = JSON.parse(placeOrderRequest.postData());

  const addressInformation = postData.addressInformation;
  const shippingAddress = addressInformation.shippingAddress;
  const payloadBillingAddress = addressInformation.billingAddress;

  expect(addressInformation.shipping_carrier_code).toEqual('tablerate');

  checkoutPage.expectAddressInPlaceOrderPayloadToBeEqual(shippingAddress, uspsAvailableAddress);
  checkoutPage.expectAddressInPlaceOrderPayloadToBeEqual(payloadBillingAddress, uspsAvailableAddress);
});
