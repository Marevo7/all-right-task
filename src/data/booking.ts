import { randomUUID } from 'node:crypto';
import type { Booking } from '../api/types';

export function uniqueSuffix(): string {
  return `${Date.now()}-${randomUUID().slice(0, 8)}`;
}

export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: `QA-${uniqueSuffix()}`,
    lastname: 'Automation',
    totalprice: 150,
    depositpaid: true,
    bookingdates: { checkin: '2030-01-10', checkout: '2030-01-15' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
