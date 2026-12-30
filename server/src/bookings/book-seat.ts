import type { PoolClient } from "pg";
import { pool } from "../db.js";
import { HttpError } from "../errors.js";
import { withTransaction } from "../transaction.js";
import { BOOKING_COLUMNS, type Booking } from "./booking.js";

type SeatRequest = { rideId: number; userId: number; pickupAddress: string };

async function takeSeat(client: PoolClient, rideId: number): Promise<number> {
  const { rows } = await client.query<{ driver_id: number }>(
    `UPDATE rides SET seats_left = seats_left - 1
     WHERE id = $1 AND seats_left > 0
     RETURNING driver_id`,
    [rideId],
  );
  if (rows[0]) return rows[0].driver_id;

  const ride = await client.query("SELECT 1 FROM rides WHERE id = $1", [rideId]);
  throw ride.rowCount
    ? new HttpError(409, "Ride is full")
    : new HttpError(404, "Ride not found");
}

export function bookSeat({ rideId, userId, pickupAddress }: SeatRequest) {
  return withTransaction(pool, async (client) => {
    const driverId = await takeSeat(client, rideId);
    const { rows } = await client.query<Booking>(
      `INSERT INTO bookings AS b (ride_id, user_id, driver_id, pickup_address, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [rideId, userId, driverId, pickupAddress],
    );
    return rows[0];
  });
}
