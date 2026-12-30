import { expect, test } from "vitest";
import {
  bookRide,
  createRide,
  newUserId,
  rideState,
  tokenFor,
  useApi,
} from "./helpers.js";

const REQUESTS = 20;

useApi();

test.for([
  { seats: 1, run: 1 },
  { seats: 1, run: 2 },
  { seats: 1, run: 3 },
  { seats: 3, run: 1 },
])(
  `$seats seat(s), ${REQUESTS} parallel requests, run $run: never overbooks`,
  async ({ seats }) => {
    const ride = await createRide(seats);

    const responses = await Promise.all(
      Array.from({ length: REQUESTS }, () => bookRide(ride.id, tokenFor(newUserId()))),
    );
    const countOf = (status: number) =>
      responses.filter((response) => response.status === status).length;

    expect({ created: countOf(201), conflicts: countOf(409) }).toEqual({
      created: seats,
      conflicts: REQUESTS - seats,
    });
    expect(await rideState(ride.id)).toEqual({ seatsLeft: 0, confirmed: seats });
  },
);
