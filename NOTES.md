# Notes

AI was used for this work. The tools and every prompt are in [docs/ai/PROMPTS.md](docs/ai/PROMPTS.md). The Task 2 design is in [DESIGN.md](DESIGN.md). Setup steps are in [README.md](README.md).

The code from the PDF was first run unchanged against a real PostgreSQL database. The tests were written against it, failed, and passed after the fixes. Run them all with `npm run check`.

## Reported problems

### 1. One seat, two bookings

- **Root cause:** the code read `seats_left`, checked it, and wrote the new number later. Two requests could both read "1 seat left" and both book. With 20 requests at once on 1 seat, the original code confirmed up to 20 bookings.
- **Fix:** one transaction in `server/src/bookings/book-seat.ts`. The first query lowers `seats_left` only if it is above 0. PostgreSQL locks that ride's row, so the second request waits, then sees 0 seats and gets `409`. The booking is saved in the same transaction. If saving fails, the seat comes back. The database also refuses a negative seat count.
- **Checked with:** `npm run test:concurrency`. It sends 20 requests at once and checks both the responses and the database. 1 seat gives 1 success, 19 conflicts, 1 booking and 0 seats left, on 3 new rides. 3 seats give 3 successes and 17 conflicts. Another test makes the insert fail and confirms the seat is returned.

### 2. Seeing another person's booking

- **Root cause:** the query looked up a booking by its ID only. It never checked the owner.
- **Fix:** the query now needs both the booking ID and the ID of the signed-in user. Another person's booking returns `404`, the same as one that does not exist, so nobody can learn which IDs are real.
- **Checked with:** `booking-access.test.ts`. User A opens A's booking, cannot open B's, and B can open B's.

### 3. Slow My Bookings page

- **Root causes:** all bookings were loaded at once. Each booking ran its own driver query (10,001 extra queries). There was no index. Every key press sent a request and drew every row again.
- **Fix on the server:** 50 bookings per page, drivers loaded in the same query, and an index on user, date and ID. The next page starts after the last booking shown, so bookings with the same time are not skipped or repeated. A second index covers searching inside addresses.
- **Fix on the page:** search waits 300 ms after typing stops, old requests are cancelled, and "Previous" and "Next" buttons show one page at a time. Changing or clearing the search always goes back to the first page. The page never holds more than 50 rows, however far the user goes.
- **API change:** the list now returns `{ "bookings": [...], "nextCursor": 123 }` instead of a plain array. Any other app that uses the list must be updated with it.
- **Checked with:** the same computer and data, 10,001 bookings for one user among 210,002 in total. These are my own local measurements, so other computers will give different times.

| First page | Before | After |
|---|---:|---:|
| Response time | about 800 ms | about 4 ms |
| Response size | 2.0 MB | 10 KB |
| Database queries | 10,002 | 1 |

The database was on the same computer, so the old time is much lower than the reported 20 seconds. With a database across a network, each of the 10,001 driver queries also waits for the network.

A search with no matches is the worst case, because every booking of that user must be ruled out. Database time for one user with 1,000,000 bookings:

| Search inside the address | Without search index | With search index |
|---|---:|---:|
| Text that does not exist | 577 ms | 0.2 ms |
| Text in only one booking | 537 ms | 4 ms |

The cost is about 0.004 ms more per new booking and extra disk space. The index needs at least 3 letters. A 1 or 2 letter search with no matches still took about 0.4 seconds on that very large account.

## Problems nobody had reported

### 4. Anyone could sign in as anyone (critical)

- **Root cause:** `jwt.decode()` reads a token but does not check its signature. A homemade token for user 2 returned user 2's bookings.
- **Fix:** `jwt.verify()` with the server's secret, only the HS256 method, a required expiry date, a strict `Bearer` header, and a check that the user ID is valid. There is no secret in the code. Setup creates a random one on each computer, and the server does not start with a missing or short secret.
- **Checked with:** missing, broken, expired, unsigned and wrongly signed tokens, and tokens with no expiry, all get `401` on all three routes. `config.test.ts` covers the secret.

### 5. SQL injection through `sort` (critical)

- **Root cause:** the `sort` value from the URL was placed directly in the SQL. Sending `pg_sleep(2)` made the database wait 2 seconds, which proves outside SQL was running.
- **Fix:** `sort` must match a fixed list. The only supported value is `created_at`. Anything else gets `400`.
- **Checked with:** tests that send unknown and harmful values.

### 6. One bad request could stop the server

- **Root cause:** database errors in async routes were not handled. On Express 4 with current Node.js, a request such as `/bookings/abc` stops the whole process. The PDF does not say which Express version is used.
- **Fix:** Express 5, which passes these errors on, one error handler for all routes, and checks on IDs, search text and pickup address. Bad input gets `400`. Unexpected errors get a plain `500` and the details go to the server log.
- **Checked with:** tests for bad IDs, blank or missing addresses, broken JSON and a forced database error.

### 7. Search showed wrong results

- **Root causes:** `marina & co` was cut at `&`. The characters `%` and `_` matched everything. A slow answer to an old search could replace a newer one.
- **Fix:** the search text is encoded, special characters are escaped, and answers to old searches are ignored.
- **Checked with:** server and page tests for each case.

### 8. Page errors

- **Root causes:** an error response or unexpected data was treated as a list and crashed the page. `.sort()` changed React state directly. Rows used their position as the key.
- **Fix:** the page checks the shape of every response before using it. There are separate loading, empty and error messages with a "Try again" button. The server's order is used as it is, and the key is the booking ID.
- **Checked with:** `web/tests/my-bookings.test.tsx`.

## Database setup

- Migrations run in one transaction behind a lock. Two servers starting together apply them once, and a failed migration leaves nothing half done.
- They also upgrade a database that already has the original tables, and keep its bookings.
- Sample data is only added to an empty database, so starting the app never deletes anything. Deleting is a separate command, `npm run db:reset`.
- **Checked with:** `database-setup.test.ts`, on a new temporary database for each test.

## Noticed but not changed

- A ride that has already left can still be booked if it has seats. The right rule is a product decision.
- A booking request has no unique request ID, so a retry after a lost response can book a second seat.
- The code that creates tokens was not included. It must add an expiry date, or its tokens will now be rejected.
- On a busy live database, create the new indexes first with `CREATE INDEX CONCURRENTLY` so bookings are not blocked.
