import { config } from '../../src/config';
import { buildBooking } from '../../src/data/booking';
import { test, expect } from '../../src/fixtures/api';

const unauthorizedCases: { name: string; token: string | undefined }[] = [
  { name: 'without a token', token: undefined },
  { name: 'with an invalid token', token: 'invalid-token' },
];

test.describe('Auth', () => {
  test('should not issue a token for wrong credentials', async ({ bookingClient }) => {
    const response = await bookingClient.createToken(config.api.username, 'wrong-password');

    expect(await response.json()).not.toHaveProperty('token');
  });
});

test.describe('Booking authorization', () => {
  for (const { name, token } of unauthorizedCases) {
    test(`should reject PUT ${name} and keep the booking unchanged`, async ({ bookingClient, existingBooking }) => {
      const response = await bookingClient.updateBooking(
        existingBooking.id,
        buildBooking({ lastname: 'Unauthorized' }),
        token,
      );

      expect(response.status()).toBe(403);
      expect(await response.text()).toBe('Forbidden');

      const getResponse = await bookingClient.getBooking(existingBooking.id);
      expect(getResponse.status()).toBe(200);
      expect(await getResponse.json()).toEqual(existingBooking.booking);
    });

    test(`should reject DELETE ${name} and keep the booking`, async ({ bookingClient, existingBooking }) => {
      const response = await bookingClient.deleteBooking(existingBooking.id, token);

      expect(response.status()).toBe(403);
      expect(await response.text()).toBe('Forbidden');

      const getResponse = await bookingClient.getBooking(existingBooking.id);
      expect(getResponse.status()).toBe(200);
      expect(await getResponse.json()).toEqual(existingBooking.booking);
    });
  }
});
