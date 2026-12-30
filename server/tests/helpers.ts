import { randomInt } from "node:crypto";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import { afterAll, beforeAll } from "vitest";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";
import { pool } from "../src/db.js";

export const MISSING_ID = 2_147_483_647;

export type ApiResponse<T> = { status: number; body: T };

let server: Server;
let baseUrl: string;

export function useApi() {
  beforeAll(async () => {
    server = createApp().listen(0);
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  });

  afterAll(async () => {
    server.close();
    await pool.end();
  });
}

export async function api<T = { error?: string }>(
  path: string,
  options: {
    token?: string;
    authorization?: string;
    method?: string;
    body?: unknown;
  } = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const authorization =
    options.authorization ?? (options.token && `Bearer ${options.token}`);
  if (authorization) headers.Authorization = authorization;
  const response = await fetch(baseUrl + path, {
    method: options.method ?? "GET",
    headers,
    body: typeof options.body === "string" ? options.body : JSON.stringify(options.body),
    signal: AbortSignal.timeout(4_000),
  });
  return { status: response.status, body: (await response.json()) as T };
}

export function bookRide(rideId: number | string, token: string, body?: unknown) {
  return api<Record<string, unknown>>(`/rides/${rideId}/book`, {
    token,
    method: "POST",
    body: body ?? { pickupAddress: "Marina Gate 1" },
  });
}

export const newUserId = () => randomInt(1_000_000, 2_000_000_000);

export function tokenFor(userId: number, options: jwt.SignOptions = {}) {
  return jwt.sign({ role: "rider" }, config.jwtSecret, {
    subject: String(userId),
    expiresIn: "1h",
    ...options,
  });
}

async function insertReturningId(sql: string, values: unknown[]) {
  const { rows } = await pool.query<{ id: number }>(sql, values);
  const id = rows[0]?.id;
  if (id === undefined) throw new Error("Insert returned no id");
  return id;
}

export function createDriver(name = "Ali Driver", phone = "+923001234567") {
  return insertReturningId(
    "INSERT INTO drivers (name, phone) VALUES ($1, $2) RETURNING id",
    [name, phone],
  );
}

export async function createRide(seatsLeft: number) {
  const driverId = await createDriver();
  const id = await insertReturningId(
    `INSERT INTO rides (driver_id, departs_at, seats_left)
     VALUES ($1, now() + interval '1 day', $2) RETURNING id`,
    [driverId, seatsLeft],
  );
  return { id, driverId };
}

export async function createBooking(booking: {
  userId: number;
  pickupAddress?: string;
  createdAt?: string;
}) {
  const ride = await createRide(1);
  return insertReturningId(
    `INSERT INTO bookings (ride_id, user_id, driver_id, pickup_address, status, created_at)
     VALUES ($1, $2, $3, $4, 'confirmed', $5) RETURNING id`,
    [
      ride.id,
      booking.userId,
      ride.driverId,
      booking.pickupAddress ?? "Blue Area 7",
      booking.createdAt ?? new Date().toISOString(),
    ],
  );
}

export async function rideState(rideId: number) {
  const { rows } = await pool.query<{ seatsLeft: number; confirmed: number }>(
    `SELECT seats_left AS "seatsLeft",
            (SELECT count(*)::int FROM bookings
             WHERE ride_id = rides.id AND status = 'confirmed') AS confirmed
     FROM rides WHERE id = $1`,
    [rideId],
  );
  return rows[0];
}
