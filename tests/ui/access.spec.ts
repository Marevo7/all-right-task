import { test, expect } from '@playwright/test';
import { InventoryPage } from '../../src/pages/InventoryPage';
import { LoginPage } from '../../src/pages/LoginPage';

test.describe('Access control', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('should redirect anonymous user from inventory to login page with error', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const loginPage = new LoginPage(page);

    await inventoryPage.goto();

    await expect(page).toHaveURL('/');
    await expect(loginPage.errorMessage).toHaveText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
    await expect(loginPage.loginButton).toBeVisible();
  });
});
