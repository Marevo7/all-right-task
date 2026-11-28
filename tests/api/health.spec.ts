import { test, expect } from '@playwright/test';

test.describe('Health check', () => {
  test('should respond 201 Created on ping', async ({ request }) => {
    const response = await request.get('/ping');

    expect(response.status()).toBe(201);
    expect(await response.text()).toBe('Created');
  });
});
