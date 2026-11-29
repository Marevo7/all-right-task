import { test as base, expect } from '@playwright/test';
import { BookingClient } from '../api/BookingClient';
import type { AuthResponse, Booking, CreateBookingResponse } from '../api/types';
import { config } from '../config';
import { buildBooking } from '../data/booking';

export interface ExistingBooking {
  id: number;
  booking: Booking;
}

interface ApiFixtures {
  bookingClient: BookingClient;
  token: string;
  existingBooking: ExistingBooking;
}

export const test = base.extend<ApiFixtures>({
  bookingClient: async ({ request }, use) => {
    await use(new BookingClient(request));
  },

  token: async ({ bookingClient }, use) => {
    const response = await bookingClient.createToken(config.api.username, config.api.password);
    expect(response.status(), 'precondition: auth should succeed').toBe(200);
    const { token } = (await response.json()) as AuthResponse;

    await use(token);
  },

  existingBooking: async ({ bookingClient, token }, use) => {
    const booking = buildBooking();
    const response = await bookingClient.createBooking(booking);
    expect(response.status(), 'precondition: booking should be created').toBe(200);
    const { bookingid } = (await response.json()) as CreateBookingResponse;

    await use({ id: bookingid, booking });

    await bookingClient.deleteBooking(bookingid, token);
  },
});

export { expect };
