import { test, expect } from '@playwright/test';
import { products } from '../../src/data/products';
import { CartPage } from '../../src/pages/CartPage';
import { Header } from '../../src/pages/Header';
import { InventoryPage } from '../../src/pages/InventoryPage';

const { backpack, boltTShirt } = products;

test.describe('Cart', () => {
  test('should add two products to the cart and remove one', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);
    const header = new Header(page);

    await test.step('Add two products from the inventory', async () => {
      await inventoryPage.goto();
      await inventoryPage.addToCart(backpack.name);
      await inventoryPage.addToCart(boltTShirt.name);

      await expect(header.cartBadge).toHaveText('2');
    });

    await test.step('Open the cart and verify its contents', async () => {
      await header.openCart();

      await expect(page).toHaveURL('/cart.html');
      await expect(cartPage.itemNames).toHaveText([backpack.name, boltTShirt.name]);
      await expect(cartPage.itemPrices).toHaveText([backpack.price, boltTShirt.price]);
    });

    await test.step('Remove one product from the cart', async () => {
      await cartPage.removeItem(backpack.name);

      await expect(header.cartBadge).toHaveText('1');
      await expect(cartPage.item(backpack.name)).toHaveCount(0);
      await expect(cartPage.itemNames).toHaveText([boltTShirt.name]);
    });
  });
});
