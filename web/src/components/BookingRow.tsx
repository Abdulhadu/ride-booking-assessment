import { memo } from "react";
import type { Booking } from "../api/bookings";

export const BookingRow = memo(function BookingRow({ booking }: { booking: Booking }) {
  return (
    <article className="booking">
      <div>
        <strong>{booking.pickup_address}</strong>
        <time dateTime={booking.created_at}>
          {new Date(booking.created_at).toLocaleString()}
        </time>
      </div>
      <div>
        <span>
          {booking.driver
            ? `${booking.driver.name}, ${booking.driver.phone}`
            : "Driver details unavailable"}
        </span>
        <span>{booking.status}</span>
      </div>
    </article>
  );
});
