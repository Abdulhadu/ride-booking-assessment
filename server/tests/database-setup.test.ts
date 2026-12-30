import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { afterEach, beforeEach, expect, test } from "vitest";
import { runMigrations } from "../scripts/run-migrations.js";
import { resetSampleData, seedIfEmpty } from "../scripts/sample-data.js";
import { config } from "../src/config.js";
import { createDatabaseIfMissing, dropDatabase } from "./databases.js";

const MIGRATIONS = new URL("../migrations/", import.meta.url);
const ALL_MIGRATIONS = [
  "001_initial_schema.sql",
  "002_list_index_and_seat_check.sql",
  "003_search_index.sql",
];

let databaseUrl: string;
let pool: pg.Pool;

beforeEach(async () => {
  const url = new URL(config.databaseUrl);
  url.pathname = `/setup_test_${randomUUID()}`;
  databaseUrl = url.href;
  await createDatabaseIfMissing(databaseUrl);
  pool = new pg.Pool({ connectionString: databaseUrl });
});

afterEach(async () => {
  await pool.end();
  await dropDatabase(databaseUrl);
});

async function countBookings() {
  const { rows } = await pool.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM bookings",
  );
  return rows[0]?.count;
}

const addBooking = () =>
  pool.query(`
    WITH driver AS (INSERT INTO drivers (name, phone) VALUES ('Ali', '1') RETURNING id),
    ride AS (
      INSERT INTO rides (driver_id, departs_at, seats_left)
      SELECT id, now(), 1 FROM driver RETURNING id, driver_id
    )
    INSERT INTO bookings (ride_id, user_id, driver_id, pickup_address, status)
    SELECT id, 1, driver_id, 'Marina', 'confirmed' FROM ride`);

test("migrations upgrade the original database without losing bookings", async () => {
  const originalSchema = (
    await readFile(new URL("001_initial_schema.sql", MIGRATIONS), "utf8")
  ).replaceAll("IF NOT EXISTS ", "");
  await pool.query(originalSchema);
  await addBooking();

  const applied = await runMigrations(pool);

  expect(applied).toEqual(ALL_MIGRATIONS);
  expect(await countBookings()).toBe(1);
});

test("migrations started at the same time are applied once", async () => {
  const runs = await Promise.all([
    runMigrations(pool),
    runMigrations(pool),
    runMigrations(pool),
  ]);

  expect(runs.flat()).toEqual(ALL_MIGRATIONS);
});

test("a failing migration leaves nothing behind and can be retried", async () => {
  const folder = await mkdtemp(join(tmpdir(), "migrations-"));
  const directory = pathToFileURL(`${folder}/`);
  try {
    await writeFile(join(folder, "001_first.sql"), "CREATE TABLE first (id INT)");
    await writeFile(join(folder, "002_second.sql"), "CREATE TABLE second (id NOPE)");
    await expect(runMigrations(pool, directory)).rejects.toThrow("nope");
    const { rows } = await pool.query("SELECT to_regclass('first') AS first");
    expect(rows).toEqual([{ first: null }]);

    await writeFile(join(folder, "002_second.sql"), "CREATE TABLE second (id INT)");

    expect(await runMigrations(pool, directory)).toEqual([
      "001_first.sql",
      "002_second.sql",
    ]);
  } finally {
    await rm(folder, { recursive: true });
  }
});

test("sample data is only added to an empty database", async () => {
  await runMigrations(pool);
  await addBooking();

  expect(await seedIfEmpty(pool)).toBe(false);
  expect(await countBookings()).toBe(1);

  await resetSampleData(pool);
  const seeded = await countBookings();
  expect(seeded).toBeGreaterThan(10_001);
  expect(await seedIfEmpty(pool)).toBe(false);
  expect(await countBookings()).toBe(seeded);
}, 30_000);

test("an empty database gets the sample data", async () => {
  await runMigrations(pool);

  expect(await seedIfEmpty(pool)).toBe(true);
  expect(await countBookings()).toBeGreaterThan(10_001);
}, 30_000);
