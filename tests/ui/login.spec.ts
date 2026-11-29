import { test, expect } from '@playwright/test';
import { config } from '../../src/config';
import { LoginPage } from '../../src/pages/LoginPage';
import { InventoryPage } from '../../src/pages/InventoryPage';

const invalidLoginCases = [
  {
    name: 'locked out user',
    username: config.ui.lockedOutUsername,
    password: config.ui.password,
    error: 'Epic sadface: Sorry, this user has been locked out.',
  },
  {
    name: 'empty username',
    username: '',
    password: config.ui.password,
    error: 'Epic sadface: Username is required',
  },
  {
    name: 'wrong password',
    username: config.ui.username,
    password: 'wrong_password',
    error: 'Epic sadface: Username and password do not match any user in this service',
  },
];

test.describe('Login', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('should log in standard user and open the inventory page', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);

    await loginPage.login(config.ui.username, config.ui.password);

    await expect(page).toHaveURL('/inventory.html');
    await expect(inventoryPage.title).toHaveText('Products');
  });

  for (const { name, username, password, error } of invalidLoginCases) {
    test(`should show error for ${name}`, async ({ page }) => {
      await loginPage.login(username, password);

      await expect(loginPage.errorMessage).toHaveText(error);
      await expect(page).toHaveURL('/');
    });
  }
});
