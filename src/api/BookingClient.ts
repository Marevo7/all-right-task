import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from './types';

function authHeaders(token?: string): Record<string, string> {
  return token === undefined ? {} : { Cookie: `token=${token}` };
}

export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  async createToken(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/auth', { data: { username, password } });
  }

  async createBooking(booking: Booking): Promise<APIResponse> {
    return this.request.post('/booking', { data: booking });
  }

  async getBooking(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  async updateBooking(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: booking, headers: authHeaders(token) });
  }

  async partialUpdateBooking(id: number, changes: Partial<Booking>, token?: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: changes, headers: authHeaders(token) });
  }

  async deleteBooking(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: authHeaders(token) });
  }
}
