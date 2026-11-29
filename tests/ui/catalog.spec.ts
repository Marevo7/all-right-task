import { test, expect } from '@playwright/test';
import { InventoryPage } from '../../src/pages/InventoryPage';
import { ProductPage } from '../../src/pages/ProductPage';

const PRODUCT_COUNT = 6;
const PRICE_FORMAT = /^\$\d+\.\d{2}$/;

let inventoryPage: InventoryPage;

test.beforeEach(async ({ page }) => {
  inventoryPage = new InventoryPage(page);
  await inventoryPage.goto();
});

test.describe('Catalog', () => {
  test('should display 6 products with name, price and add to cart button', async () => {
    await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);

    for (let index = 0; index < PRODUCT_COUNT; index++) {
      const item = inventoryPage.getItem(index);
      await expect(item.name).toHaveText(/\S/);
      await expect(item.price).toHaveText(PRICE_FORMAT);
      await expect(item.addToCartButton).toBeVisible();
    }
  });

  test('should show the same name and price on the product details page', async ({ page }) => {
    const productPage = new ProductPage(page);
    const item = inventoryPage.getItem(0);
    const name = await item.name.innerText();
    const price = await item.price.innerText();

    await item.name.click();

    await expect(page).toHaveURL(/\/inventory-item\.html\?id=\d+$/);
    await expect(productPage.backToProductsButton).toBeVisible();
    await expect(productPage.name).toHaveText(name);
    await expect(productPage.price).toHaveText(price);
  });
});

test.describe('Sorting', () => {
  test('should sort products by name from Z to A', async () => {
    await inventoryPage.sortBy('za');
    await expect(inventoryPage.activeSortOption).toHaveText('Name (Z to A)');
    await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);

    const names = await inventoryPage.getItemNames();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a, 'en')));
  });

  test('should sort products by price from low to high', async () => {
    await inventoryPage.sortBy('lohi');
    await expect(inventoryPage.activeSortOption).toHaveText('Price (low to high)');
    await expect(inventoryPage.items).toHaveCount(PRODUCT_COUNT);

    const prices = await inventoryPage.getItemPricesInCents();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});
