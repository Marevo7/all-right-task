import { defineConfig, devices } from '@playwright/test';
import { config } from './src/config';

const uiUse = {
  ...devices['Desktop Chrome'],
  baseURL: config.ui.baseURL,
  testIdAttribute: 'data-test',
};

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'ui-setup',
      testDir: './tests/ui',
      testMatch: /.*\.setup\.ts/,
      use: uiUse,
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      dependencies: ['ui-setup'],
      use: {
        ...uiUse,
        storageState: config.ui.authFile,
      },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: config.api.baseURL,
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      },
    },
  ],
});
