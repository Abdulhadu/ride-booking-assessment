CREATE TABLE IF NOT EXISTS drivers (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL,
  phone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rides (
  id         SERIAL PRIMARY KEY,
  driver_id  INT NOT NULL REFERENCES drivers(id),
  departs_at TIMESTAMPTZ NOT NULL,
  seats_left INT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id             SERIAL PRIMARY KEY,
  ride_id        INT NOT NULL REFERENCES rides(id),
  user_id        INT NOT NULL,
  driver_id      INT NOT NULL,
  pickup_address TEXT NOT NULL,
  status         TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
