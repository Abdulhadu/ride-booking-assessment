import { Router } from "express";
import { requireAuth } from "../auth.js";
import { bookSeat } from "../bookings/book-seat.js";
import { findBooking, listBookings } from "../bookings/find-bookings.js";
import {
  bookSeatBody,
  bookSeatParams,
  bookingParams,
  listBookingsQuery,
} from "../bookings/input.js";
import { HttpError } from "../errors.js";
import { parseInput } from "../validation.js";

export const router = Router();

router.post("/rides/:rideId/book", requireAuth, async (req, res) => {
  const { rideId } = parseInput(bookSeatParams, req.params);
  const { pickupAddress } = parseInput(bookSeatBody, req.body);

  const booking = await bookSeat({ rideId, userId: req.user.id, pickupAddress });
  res.status(201).json(booking);
});

router.get("/bookings/:id", requireAuth, async (req, res) => {
  const { id } = parseInput(bookingParams, req.params);

  const booking = await findBooking(req.user.id, id);
  if (!booking) throw new HttpError(404, "Not found");
  res.json(booking);
});

router.get("/bookings", requireAuth, async (req, res) => {
  const query = parseInput(listBookingsQuery, req.query);

  res.json(await listBookings({ userId: req.user.id, ...query }));
});
