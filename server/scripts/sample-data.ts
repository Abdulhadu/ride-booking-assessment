import type { Pool, PoolClient } from "pg";
import { withTransaction } from "../src/transaction.js";

const INSERT_SAMPLE_DATA = `
  INSERT INTO drivers (name, phone)
  SELECT 'Driver ' || n, '+92300' || lpad(n::text, 7, '0')
  FROM generate_series(1, 50) AS n;

  INSERT INTO rides (driver_id, departs_at, seats_left) VALUES
    (1, now() + interval '1 day', 1),
    (2, now() + interval '1 day', 0),
    (3, now() + interval '1 day', 3);

  INSERT INTO rides (driver_id, departs_at, seats_left)
  SELECT n, now() - interval '1 day', 0
  FROM generate_series(1, 50) AS n;

  INSERT INTO bookings (ride_id, user_id, driver_id, pickup_address, status, created_at)
  SELECT
    3 + driver, 1, driver,
    CASE
      WHEN n = 10001 THEN 'Marina & Co Tower'
      WHEN n % 20 = 0 THEN 'MARINA Walk ' || n
      WHEN n % 10 = 0 THEN 'Marina Gate ' || n
      ELSE 'Blue Area ' || n
    END,
    'confirmed',
    now() - (n / 5) * interval '1 minute'
  FROM generate_series(1, 10001) AS n, LATERAL (SELECT 1 + n % 50 AS driver) AS d;

  INSERT INTO bookings (ride_id, user_id, driver_id, pickup_address, status)
  VALUES (4, 2, 1, 'Marina Heights, user 2', 'confirmed');

  INSERT INTO bookings (ride_id, user_id, driver_id, pickup_address, status, created_at)
  SELECT
    3 + driver, 1000 + n % 500, driver, 'Marina Street ' || n, 'confirmed',
    now() - n * interval '10 seconds'
  FROM generate_series(1, 200000) AS n, LATERAL (SELECT 1 + n % 50 AS driver) AS d;
`;

const lockTables = (client: PoolClient) =>
  client.query("LOCK TABLE drivers, rides, bookings IN SHARE ROW EXCLUSIVE MODE");

export async function seedIfEmpty(pool: Pool): Promise<boolean> {
  const seeded = await withTransaction(pool, async (client) => {
    await lockTables(client);
    const { rows } = await client.query<{ hasData: boolean }>(
      `SELECT EXISTS (SELECT FROM drivers) OR EXISTS (SELECT FROM rides)
         OR EXISTS (SELECT FROM bookings) AS "hasData"`,
    );
    if (rows[0]?.hasData) return false;
    await client.query(INSERT_SAMPLE_DATA);
    return true;
  });
  if (seeded) await pool.query("VACUUM ANALYZE bookings");
  return seeded;
}

export async function resetSampleData(pool: Pool): Promise<void> {
  await withTransaction(pool, async (client) => {
    await client.query("TRUNCATE bookings, rides, drivers RESTART IDENTITY");
    await client.query(INSERT_SAMPLE_DATA);
  });
  await pool.query("VACUUM ANALYZE bookings");
}
