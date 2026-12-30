import { afterEach, expect, test, vi } from "vitest";
import { pool } from "../src/db.js";
import {
  MISSING_ID,
  bookRide,
  createRide,
  newUserId,
  rideState,
  tokenFor,
  useApi,
} from "./helpers.js";

const FAILING_ADDRESS = "force-insert-failure";

useApi();

async function withFailingInserts(run: () => Promise<void>) {
  await pool.query(`
    CREATE OR REPLACE FUNCTION fail_marked_booking() RETURNS trigger AS $$
    BEGIN RAISE EXCEPTION 'forced insert failure'; END $$ LANGUAGE plpgsql;
    CREATE OR REPLACE TRIGGER fail_marked_booking BEFORE INSERT ON bookings
    FOR EACH ROW WHEN (NEW.pickup_address = '${FAILING_ADDRESS}')
    EXECUTE FUNCTION fail_marked_booking();
  `);
  try {
    await run();
  } finally {
    await pool.query("DROP FUNCTION fail_marked_booking CASCADE");
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

test("books a seat for the signed-in user", async () => {
  const ride = await createRide(2);
  const userId = newUserId();

  const response = await bookRide(ride.id, tokenFor(userId), {
    pickupAddress: "  Marina Gate 1  ",
    userId: 1,
  });

  expect(response.status).toBe(201);
  expect(response.body).toMatchObject({
    ride_id: ride.id,
    user_id: userId,
    driver_id: ride.driverId,
    pickup_address: "Marina Gate 1",
    status: "confirmed",
  });
  expect(await rideState(ride.id)).toEqual({ seatsLeft: 1, confirmed: 1 });
});

test("rejects a full ride without changing it", async () => {
  const ride = await createRide(0);

  const response = await bookRide(ride.id, tokenFor(newUserId()));

  expect(response).toEqual({ status: 409, body: { error: "Ride is full" } });
  expect(await rideState(ride.id)).toEqual({ seatsLeft: 0, confirmed: 0 });
});

test("returns 404 for a ride that does not exist", async () => {
  const response = await bookRide(MISSING_ID, tokenFor(newUserId()));

  expect(response).toEqual({ status: 404, body: { error: "Ride not found" } });
});

test("gives the seat back when the booking insert fails", async () => {
  const ride = await createRide(1);
  const log = vi.spyOn(console, "error").mockReturnValue(undefined);

  await withFailingInserts(async () => {
    const response = await bookRide(ride.id, tokenFor(newUserId()), {
      pickupAddress: FAILING_ADDRESS,
    });
    expect(response).toEqual({ status: 500, body: { error: "Internal server error" } });
  });

  expect(log).toHaveBeenCalledOnce();
  expect(await rideState(ride.id)).toEqual({ seatsLeft: 1, confirmed: 0 });
  expect(pool.idleCount).toBe(pool.totalCount);
});

test.for([
  ["missing", {}],
  ["blank", { pickupAddress: "   " }],
  ["not text", { pickupAddress: 42 }],
  ["too long", { pickupAddress: "x".repeat(501) }],
  ["impossible to store", { pickupAddress: "Marina\0" }],
  ["inside broken JSON", '{"pickupAddress":'],
] as const)("rejects a pickup address that is %s", async ([, body]) => {
  const ride = await createRide(1);

  const response = await bookRide(ride.id, tokenFor(newUserId()), body);

  expect(response.status).toBe(400);
  expect(await rideState(ride.id)).toEqual({ seatsLeft: 1, confirmed: 0 });
});

test.for(["abc", "0", "-1", "1.5", "2147483648"])(
  "rejects ride id %s",
  async (rideId) => {
    const response = await bookRide(rideId, tokenFor(newUserId()));

    expect(response.status).toBe(400);
  },
);
