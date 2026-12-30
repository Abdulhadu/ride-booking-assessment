import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { pool } from "../src/db.js";
import {
  api,
  createBooking,
  createDriver,
  MISSING_ID,
  newUserId,
  tokenFor,
  useApi,
} from "./helpers.js";

type ListedBooking = {
  id: number;
  pickup_address: string;
  created_at: string;
  driver: { name: string; phone: string };
};
type Page = { bookings: ListedBooking[]; nextCursor: number | null };

const LARGE_ACCOUNT_SIZE = 10_001;
const largeAccount = newUserId();

useApi();

const list = (userId: number, query: Record<string, string> = {}) =>
  api<Page>(`/bookings?${new URLSearchParams(query).toString()}`, {
    token: tokenFor(userId),
  });

const addressesOf = (page: Page) =>
  page.bookings.map((booking) => booking.pickup_address).sort();

beforeAll(async () => {
  const driverId = await createDriver();
  await pool.query(
    `INSERT INTO rides (driver_id, departs_at, seats_left) VALUES ($1, now(), 0)`,
    [driverId],
  );
  await pool.query(
    `INSERT INTO bookings (ride_id, user_id, driver_id, pickup_address, status, created_at)
     SELECT (SELECT max(id) FROM rides), $1, $2, 'Marina ' || n, 'confirmed',
            now() - (n / 7) * interval '1 microsecond'
     FROM generate_series(1, $3::int) AS n`,
    [largeAccount, driverId, LARGE_ACCOUNT_SIZE],
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("a 10,001 booking account gets one page of 50 from a single query", async () => {
  const query = vi.spyOn(pool, "query");

  const response = await list(largeAccount);

  expect(response.status).toBe(200);
  expect(response.body.bookings).toHaveLength(50);
  expect(query).toHaveBeenCalledOnce();
});

test("each booking includes its own driver's name and phone", async () => {
  const userId = newUserId();
  const id = await createBooking({ userId });
  const driverId = await createDriver("Sana Driver", "+923009999999");
  await pool.query("UPDATE bookings SET driver_id = $1 WHERE id = $2", [driverId, id]);

  const response = await list(userId);

  expect(response.body.bookings[0]?.driver).toEqual({
    name: "Sana Driver",
    phone: "+923009999999",
  });
});

test("paging visits every booking once, newest first, even with equal timestamps", async () => {
  const { rows } = await pool.query<{ id: number }>(
    "SELECT id FROM bookings WHERE user_id = $1 ORDER BY created_at DESC, id DESC",
    [largeAccount],
  );
  const seen: number[] = [];
  let cursor: number | null = null;

  do {
    const { body }: { body: Page } = await list(
      largeAccount,
      cursor === null ? {} : { cursor: String(cursor) },
    );
    seen.push(...body.bookings.map((booking) => booking.id));
    cursor = body.nextCursor;
  } while (cursor !== null);

  expect(seen).toEqual(rows.map((row) => row.id));
}, 30_000);

test("an unknown cursor or another user's booking id is rejected, not shown as the end", async () => {
  const userId = newUserId();
  await createBooking({ userId });
  const foreignId = await createBooking({ userId: newUserId() });

  const foreign = await list(userId, { cursor: String(foreignId) });
  const missing = await list(userId, { cursor: String(MISSING_ID) });

  expect(foreign).toEqual({ status: 400, body: { error: "Invalid cursor" } });
  expect(missing).toEqual(foreign);
});

test("a cursor on the last booking returns a genuine empty page", async () => {
  const userId = newUserId();
  const lastId = await createBooking({ userId });

  const response = await list(userId, { cursor: String(lastId) });

  expect(response).toEqual({ status: 200, body: { bookings: [], nextCursor: null } });
});

test("search is a case-insensitive match on the whole search text", async () => {
  const userId = newUserId();
  for (const pickupAddress of [
    "Marina Gate",
    "MARINA Walk",
    "marina & co",
    "Blue Area",
  ]) {
    await createBooking({ userId, pickupAddress });
  }

  const marina = await list(userId, { search: "marina" });
  const upper = await list(userId, { search: "MARINA" });
  const ampersand = await list(userId, { search: "marina & co" });
  const nothing = await list(userId, { search: "nowhere" });

  expect(addressesOf(marina.body)).toEqual(["MARINA Walk", "Marina Gate", "marina & co"]);
  expect(addressesOf(upper.body)).toEqual(addressesOf(marina.body));
  expect(addressesOf(ampersand.body)).toEqual(["marina & co"]);
  expect(nothing.body).toEqual({ bookings: [], nextCursor: null });
});

test("search treats %, _ and backslash as ordinary characters", async () => {
  const userId = newUserId();
  for (const pickupAddress of ["50% Tower", "Gate_5", "C:\\Yard", "Plain Road"]) {
    await createBooking({ userId, pickupAddress });
  }

  expect(addressesOf((await list(userId, { search: "%" })).body)).toEqual(["50% Tower"]);
  expect(addressesOf((await list(userId, { search: "_" })).body)).toEqual(["Gate_5"]);
  expect(addressesOf((await list(userId, { search: "\\" })).body)).toEqual(["C:\\Yard"]);
});

test("sort=created_at returns the newest booking first", async () => {
  const userId = newUserId();
  const older = await createBooking({ userId, createdAt: "2026-01-01T00:00:00Z" });
  const newer = await createBooking({ userId, createdAt: "2026-02-01T00:00:00Z" });

  const response = await list(userId, { sort: "created_at" });

  expect(response.body.bookings.map((booking) => booking.id)).toEqual([newer, older]);
});

const unsupportedQueries: Record<string, string>[] = [
  { sort: "id" },
  { sort: "(SELECT CASE WHEN true THEN 1 ELSE 1/0 END)" },
  { sort: "constructor" },
  { cursor: "abc" },
  { search: "x".repeat(201) },
];

test.for(unsupportedQueries)("rejects unsupported list input %o", async (query) => {
  const response = await list(newUserId(), query);

  expect(response.status).toBe(400);
});
