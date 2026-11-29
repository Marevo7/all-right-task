import { test as setup, expect } from '@playwright/test';
import { config } from '../../src/config';
import { LoginPage } from '../../src/pages/LoginPage';
import { InventoryPage } from '../../src/pages/InventoryPage';

setup('authenticate as standard user', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);

  await loginPage.goto();
  await loginPage.login(config.ui.username, config.ui.password);
  await expect(inventoryPage.title).toBeVisible();

  await page.context().storageState({ path: config.ui.authFile });
});
