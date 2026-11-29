import type { AuthResponse, Booking, CreateBookingResponse } from '../../src/api/types';
import { config } from '../../src/config';
import { buildBooking, uniqueSuffix } from '../../src/data/booking';
import { test, expect } from '../../src/fixtures/api';

test.describe('Booking API', () => {
  test('should create, read, update, patch and delete a booking', async ({ bookingClient }) => {
    const booking = buildBooking();
    const updatedBooking = buildBooking({
      lastname: 'Updated',
      totalprice: 275,
      depositpaid: false,
      bookingdates: { checkin: '2030-02-01', checkout: '2030-02-07' },
      additionalneeds: 'Late checkout',
    });
    const changes: Pick<Booking, 'firstname' | 'totalprice'> = {
      firstname: `QA-patched-${uniqueSuffix()}`,
      totalprice: 999,
    };
    const patchedBooking: Booking = { ...updatedBooking, ...changes };

    const token = await test.step('Authenticate', async () => {
      const response = await bookingClient.createToken(config.api.username, config.api.password);

      expect(response.status()).toBe(200);
      const body = (await response.json()) as AuthResponse;
      expect(body).toEqual({ token: expect.any(String) });
      expect(body.token.length).toBeGreaterThan(0);
      return body.token;
    });

    const bookingId = await test.step('Create a booking', async () => {
      const response = await bookingClient.createBooking(booking);

      expect(response.status()).toBe(200);
      const body = (await response.json()) as CreateBookingResponse;
      expect(body).toEqual({ bookingid: expect.any(Number), booking });
      return body.bookingid;
    });

    await test.step('Get the created booking', async () => {
      const response = await bookingClient.getBooking(bookingId);

      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual(booking);
    });

    await test.step('Fully update the booking', async () => {
      const response = await bookingClient.updateBooking(bookingId, updatedBooking, token);

      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual(updatedBooking);

      const getResponse = await bookingClient.getBooking(bookingId);
      expect(getResponse.status()).toBe(200);
      expect(await getResponse.json()).toEqual(updatedBooking);
    });

    await test.step('Partially update firstname and totalprice', async () => {
      const response = await bookingClient.partialUpdateBooking(bookingId, changes, token);

      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual(patchedBooking);

      const getResponse = await bookingClient.getBooking(bookingId);
      expect(getResponse.status()).toBe(200);
      expect(await getResponse.json()).toEqual(patchedBooking);
    });

    await test.step('Delete the booking', async () => {
      const response = await bookingClient.deleteBooking(bookingId, token);

      expect(response.status()).toBe(201);
      expect(await response.text()).toBe('Created');
    });

    await test.step('Verify the booking no longer exists', async () => {
      const response = await bookingClient.getBooking(bookingId);

      expect(response.status()).toBe(404);
      expect(await response.text()).toBe('Not Found');
    });
  });
});
