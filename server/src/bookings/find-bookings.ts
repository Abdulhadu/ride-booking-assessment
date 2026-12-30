import { pool } from "../db.js";
import { HttpError } from "../errors.js";
import { BOOKING_COLUMNS, type Booking } from "./booking.js";
import { SORTS, type SortName } from "./sorts.js";

const PAGE_SIZE = 50;

type ListedBooking = Booking & { driver: { name: string; phone: string } | null };

type ListRequest = {
  userId: number;
  search: string;
  sort: SortName;
  cursor?: number | undefined;
};

const escapeLikePattern = (text: string) => text.replace(/[\\%_]/g, "\\$&");

export async function findBooking(userId: number, bookingId: number) {
  const { rows } = await pool.query<Booking>(
    `SELECT ${BOOKING_COLUMNS} FROM bookings b WHERE b.id = $1 AND b.user_id = $2`,
    [bookingId, userId],
  );
  return rows[0];
}

export async function listBookings({ userId, search, sort, cursor }: ListRequest) {
  const { orderBy, nextPage } = SORTS[sort];
  const { rows } = await pool.query<ListedBooking>(
    `SELECT ${BOOKING_COLUMNS},
            CASE WHEN d.id IS NOT NULL
              THEN json_build_object('name', d.name, 'phone', d.phone)
            END AS driver
     FROM bookings b
     LEFT JOIN drivers d ON d.id = b.driver_id
     WHERE b.user_id = $1
       AND b.pickup_address ILIKE $2
       AND ($3::int IS NULL OR (b.created_at, b.id) ${nextPage} (
         SELECT last.created_at, last.id FROM bookings last
         WHERE last.id = $3 AND last.user_id = $1
       ))
     ORDER BY ${orderBy}
     LIMIT $4`,
    [userId, `%${escapeLikePattern(search)}%`, cursor ?? null, PAGE_SIZE + 1],
  );

  if (rows.length === 0 && cursor !== undefined && !(await findBooking(userId, cursor))) {
    throw new HttpError(400, "Invalid cursor");
  }

  const bookings = rows.slice(0, PAGE_SIZE);
  const hasMore = rows.length > PAGE_SIZE;
  return { bookings, nextCursor: hasMore ? (bookings.at(-1)?.id ?? null) : null };
}
