export type Booking = {
  id: number;
  ride_id: number;
  user_id: number;
  driver_id: number;
  pickup_address: string;
  status: string;
  created_at: Date;
};

export const BOOKING_COLUMNS =
  "b.id, b.ride_id, b.user_id, b.driver_id, b.pickup_address, b.status, b.created_at";
