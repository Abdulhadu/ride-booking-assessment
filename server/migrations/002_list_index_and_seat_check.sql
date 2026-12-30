CREATE INDEX bookings_user_newest_idx ON bookings (user_id, created_at DESC, id DESC);

ALTER TABLE rides ADD CONSTRAINT rides_seats_left_not_negative CHECK (seats_left >= 0);
