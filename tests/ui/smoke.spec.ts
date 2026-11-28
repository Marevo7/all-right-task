import { test, expect } from '@playwright/test';

test.describe('Smoke', () => {
  test('should show login button on the login page', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('login-button')).toBeVisible();
  });
});
