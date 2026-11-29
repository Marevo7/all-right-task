import { test, expect } from '@playwright/test';
import { products } from '../../src/data/products';
import { CartPage } from '../../src/pages/CartPage';
import { CheckoutCompletePage } from '../../src/pages/CheckoutCompletePage';
import { CheckoutInformationPage, type CustomerInformation } from '../../src/pages/CheckoutInformationPage';
import { CheckoutOverviewPage } from '../../src/pages/CheckoutOverviewPage';
import { Header } from '../../src/pages/Header';
import { InventoryPage } from '../../src/pages/InventoryPage';

const orderedProducts = [products.backpack, products.boltTShirt];
const productNames = orderedProducts.map((product) => product.name);
const productPrices = orderedProducts.map((product) => product.price);

const customer: CustomerInformation = {
  firstName: 'John',
  lastName: 'Doe',
  postalCode: '12345',
};

const requiredFieldCases: { field: string; overrides: Partial<CustomerInformation>; error: string }[] = [
  { field: 'first name', overrides: { firstName: '' }, error: 'Error: First Name is required' },
  { field: 'last name', overrides: { lastName: '' }, error: 'Error: Last Name is required' },
  { field: 'postal code', overrides: { postalCode: '' }, error: 'Error: Postal Code is required' },
];

test.describe('Checkout', () => {
  test('should complete checkout with correct order totals', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);
    const informationPage = new CheckoutInformationPage(page);
    const overviewPage = new CheckoutOverviewPage(page);
    const completePage = new CheckoutCompletePage(page);
    const header = new Header(page);

    await test.step('Add two products to the cart', async () => {
      await inventoryPage.goto();
      for (const product of orderedProducts) {
        await inventoryPage.addToCart(product.name);
      }

      await expect(header.cartBadge).toHaveText(String(orderedProducts.length));
    });

    await test.step('Open the cart and start checkout', async () => {
      await header.openCart();
      await expect(cartPage.itemNames).toHaveText(productNames);

      await cartPage.checkout();

      await expect(page).toHaveURL('/checkout-step-one.html');
    });

    await test.step('Fill in customer information', async () => {
      await informationPage.submit(customer);

      await expect(page).toHaveURL('/checkout-step-two.html');
    });

    await test.step('Verify order items and totals on the overview', async () => {
      await expect(overviewPage.itemNames).toHaveText(productNames);
      await expect(overviewPage.itemPrices).toHaveText(productPrices);

      const itemPrices = await overviewPage.getItemPricesInCents();
      const subtotal = await overviewPage.getSubtotalInCents();
      const tax = await overviewPage.getTaxInCents();
      const total = await overviewPage.getTotalInCents();

      expect(subtotal).toBe(itemPrices.reduce((sum, price) => sum + price, 0));
      expect(total).toBe(subtotal + tax);
    });

    await test.step('Finish the order', async () => {
      await overviewPage.finish();

      await expect(page).toHaveURL('/checkout-complete.html');
      await expect(completePage.completeHeader).toBeVisible();
      await expect(completePage.completeHeader).toHaveText('Thank you for your order!');
      await expect(header.cartBadge).toBeHidden();
    });
  });
});

test.describe('Checkout information form', () => {
  let informationPage: CheckoutInformationPage;

  test.beforeEach(async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);
    const header = new Header(page);
    informationPage = new CheckoutInformationPage(page);

    await inventoryPage.goto();
    await inventoryPage.addToCart(products.backpack.name);
    await header.openCart();
    await cartPage.checkout();

    await expect(page).toHaveURL('/checkout-step-one.html');
  });

  for (const { field, overrides, error } of requiredFieldCases) {
    test(`should show error for empty ${field}`, async ({ page }) => {
      await informationPage.submit({ ...customer, ...overrides });

      await expect(informationPage.errorMessage).toHaveText(error);
      await expect(page).toHaveURL('/checkout-step-one.html');
    });
  }

  test.fail('should show error for whitespace-only first name', async ({ page }) => {
    test.info().annotations.push({
      type: 'bug',
      description: 'BUG-001: Checkout form accepts whitespace-only values',
    });

    await informationPage.submit({ ...customer, firstName: '   ' });

    await expect(informationPage.errorMessage).toHaveText('Error: First Name is required');
    await expect(page).toHaveURL('/checkout-step-one.html');
  });
});
