import * as z from "zod/mini";
import { authHeaders } from "../auth";

const bookingSchema = z.object({
  id: z.int(),
  pickup_address: z.string(),
  status: z.string(),
  created_at: z.iso.datetime(),
  driver: z.nullable(z.object({ name: z.string(), phone: z.string() })),
});

const bookingPageSchema = z.object({
  bookings: z.array(bookingSchema),
  nextCursor: z.nullable(z.int()),
});

export type Booking = z.infer<typeof bookingSchema>;

type BookingQuery = { search: string; cursor: number | null; signal: AbortSignal };

export async function fetchBookings({ search, cursor, signal }: BookingQuery) {
  const query = new URLSearchParams({ search });
  if (cursor !== null) query.set("cursor", String(cursor));

  const response = await fetch(`/api/bookings?${query.toString()}`, {
    headers: authHeaders(),
    signal,
  });
  if (!response.ok) {
    throw new Error(`Bookings request failed with status ${response.status}`);
  }
  return bookingPageSchema.parse(await response.json());
}
