import { z } from "zod";
import { idSchema, textSchema } from "../validation.js";
import { DEFAULT_SORT, SORT_NAMES } from "./sorts.js";

export const bookSeatParams = z.object({ rideId: idSchema });

export const bookSeatBody = z.object({ pickupAddress: textSchema(500).min(1) });

export const bookingParams = z.object({ id: idSchema });

export const listBookingsQuery = z.object({
  search: textSchema(200).default(""),
  sort: z.enum(SORT_NAMES).default(DEFAULT_SORT),
  cursor: idSchema.optional(),
});
