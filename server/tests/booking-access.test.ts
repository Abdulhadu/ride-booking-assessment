import jwt from "jsonwebtoken";
import { beforeAll, expect, test } from "vitest";
import { config } from "../src/config.js";
import {
  MISSING_ID,
  api,
  createBooking,
  createRide,
  newUserId,
  rideState,
  tokenFor,
  useApi,
} from "./helpers.js";

useApi();

const userA = newUserId();
const userB = newUserId();
let bookingA: number;
let bookingB: number;
let ride: { id: number };

beforeAll(async () => {
  bookingA = await createBooking({ userId: userA, pickupAddress: "Marina A" });
  bookingB = await createBooking({ userId: userB, pickupAddress: "Marina B" });
  ride = await createRide(1);
});

test("each user can open their own booking", async () => {
  const a = await api(`/bookings/${bookingA}`, { token: tokenFor(userA) });
  const b = await api(`/bookings/${bookingB}`, { token: tokenFor(userB) });

  expect(a).toMatchObject({ status: 200, body: { id: bookingA, user_id: userA } });
  expect(b).toMatchObject({ status: 200, body: { id: bookingB, user_id: userB } });
});

test("another user's booking looks exactly like one that does not exist", async () => {
  const notMine = await api(`/bookings/${bookingB}`, { token: tokenFor(userA) });
  const missing = await api(`/bookings/${MISSING_ID}`, { token: tokenFor(userA) });

  expect(notMine).toEqual({ status: 404, body: { error: "Not found" } });
  expect(missing).toEqual(notMine);
});

test("rejects a malformed booking id", async () => {
  const response = await api("/bookings/abc", { token: tokenFor(userA) });

  expect(response.status).toBe(400);
});

test.for(["/bookings", "/bookings?search=marina&sort=created_at"])(
  "GET %s returns only the signed-in user's bookings",
  async (path) => {
    const response = await api<{ bookings: { id: number }[] }>(path, {
      token: tokenFor(userA),
    });

    expect(response.status).toBe(200);
    expect(response.body.bookings.map((booking) => booking.id)).toEqual([bookingA]);
  },
);

const hour = Math.floor(Date.now() / 1000) + 3600;
const badTokens: [string, string | undefined][] = [
  ["missing", undefined],
  ["malformed", "not-a-jwt"],
  ["expired", tokenFor(userA, { expiresIn: -10 })],
  [
    "signed with another secret",
    jwt.sign({ sub: String(userA), exp: hour }, "x".repeat(32)),
  ],
  ["unsigned", jwt.sign({ sub: String(userA), exp: hour }, "", { algorithm: "none" })],
  [
    "signed with another algorithm",
    jwt.sign({ sub: String(userA), role: "rider", exp: hour }, config.jwtSecret, {
      algorithm: "HS512",
    }),
  ],
  [
    "without an expiry",
    jwt.sign({ sub: String(userA), role: "rider" }, config.jwtSecret),
  ],
  ["without a role", jwt.sign({ sub: String(userA), exp: hour }, config.jwtSecret)],
  [
    "for a user id that is not a number",
    jwt.sign({ sub: "admin", role: "rider", exp: hour }, config.jwtSecret),
  ],
];

test.for(badTokens)("every route returns 401 when the token is %s", async ([, token]) => {
  const responses = await Promise.all([
    api("/bookings", { token }),
    api(`/bookings/${bookingA}`, { token }),
    api(`/rides/${ride.id}/book`, {
      token,
      method: "POST",
      body: { pickupAddress: "Marina" },
    }),
  ]);

  for (const response of responses) {
    expect(response).toEqual({ status: 401, body: { error: "Unauthorized" } });
  }
  expect(await rideState(ride.id)).toEqual({ seatsLeft: 1, confirmed: 0 });
});

test.for(["", "Basic ", "Token ", "Bearer  ", "Bearer Bearer "])(
  "rejects a valid token sent with the scheme %o",
  async (scheme) => {
    const response = await api("/bookings", { authorization: scheme + tokenFor(userA) });

    expect(response.status).toBe(401);
  },
);

test("the Bearer scheme is not case-sensitive", async () => {
  const response = await api("/bookings", { authorization: `bearer ${tokenFor(userA)}` });

  expect(response.status).toBe(200);
});
