# Milestones

| Milestone | Started by | Status |
|---|---|---|
| [1. Run the original app and reproduce the bugs](#milestone-1-run-the-original-app-and-reproduce-the-bugs) | Prompt 2 | Completed |
| [2. Stop overbooking](#milestone-2-stop-overbooking) | Prompt 3 | Completed |
| [3. Secure sign-in, bookings and sorting](#milestone-3-secure-sign-in-bookings-and-sorting) | Prompt 4 | Completed |
| [4. Make My Bookings fast](#milestone-4-make-my-bookings-fast) | Prompt 5 | Completed |
| [5. Design surge pricing](#milestone-5-design-surge-pricing) | Prompt 6 | Completed |
| [6. Documents and final check](#milestone-6-documents-and-final-check) | Prompts 1 and 3 | Completed |
| [7. Fix the first review](#milestone-7-fix-the-first-review) | Prompt 4 | Completed |
| [8. Fix the second review](#milestone-8-fix-the-second-review) | Prompt 5 | Completed |
| [9. Payment recovery in the design](#milestone-9-payment-recovery-in-the-design) | Prompt 6 | Completed |
| [10. Try the API in the browser](#milestone-10-try-the-api-in-the-browser) | Prompt 10 | Completed |

**How the work was approved.** Prompt 1 asked for a plan divided into milestones, and then the build. Milestones 1 to 6 all came from that prompt. The server fixes for milestones 2, 3 and 4 were written together, and each milestone has its own test cases. After that, each milestone started only when the user asked for it. The prompts are in [PROMPTS.md](PROMPTS.md).

**Rule for every code milestone.** `npm run check` had to pass before the milestone was completed. The rules are in [RULES.md](RULES.md).

## Before manual testing

Start the app and reset the sample data:

```
docker compose up --build -d
docker compose exec server npm run db:reset
```

- My Bookings page: http://localhost:5173
- API page: http://localhost:5173/docs. You are already signed in as user 1.

If you do not use Docker, see Option 2 in the [README](../../README.md). In the commands below, leave out `docker compose exec server`.

---

## Milestone 1: Run the original app and reproduce the bugs

**Status:** Completed

**Goal:** Run the code from the PDF without changes on a real PostgreSQL database, and see each bug happen before fixing it.

**What was found in the original code**

| Check | Result |
|---|---|
| 20 requests at once for 1 seat | Up to 20 bookings confirmed |
| A homemade token for user 2 | Accepted |
| `pg_sleep(2)` in `sort` | The database waited 2 seconds |
| 10,001 bookings | About 800 ms and 2 MB for one page load |

**Manual test**

1. Run the reset command above.
2. It should print the sample data: ride 1 has 1 seat, ride 2 is full, ride 3 has 3 seats, and user 1 has 10,001 bookings.

---

## Milestone 2: Stop overbooking

**Status:** Completed

**Goal:** A ride never gets more bookings than seats, and a failed booking gives the seat back.

**Test cases:** `concurrent-booking.test.ts` and `book-seat.test.ts` in `server/tests`

| Case | Expected |
|---|---|
| 1 seat, 20 requests at once, on 3 new rides | 1 booked, 19 get `409`, 0 seats left |
| 3 seats, 20 requests at once | 3 booked, 17 get `409`, 0 seats left |
| Full ride | `409`, nothing changes |
| Ride that does not exist | `404` |
| Saving the booking fails | `500`, the seat is given back |
| Missing, blank or too long address | `400` |

**Manual test**

1. Run `docker compose exec server npm run test:concurrency`. All 4 tests should pass.
2. On the API page, open **Book one seat on a ride** and choose **Ride 1**.
3. Press **Execute**. The answer is `201`.
4. Press **Execute** again. The answer is `409`, "Ride is full".

---

## Milestone 3: Secure sign-in, bookings and sorting

**Status:** Completed

**Goal:** Only real tokens work, users see only their own bookings, and nobody can put SQL in the URL.

**Test cases:** `booking-access.test.ts` and `list-bookings.test.ts` in `server/tests`

| Case | Expected |
|---|---|
| Own booking | `200` |
| Another user's booking | `404`, the same as a booking that does not exist |
| Missing, broken, expired, unsigned or wrongly signed token | `401` on every route |
| List and search | Only the signed-in user's bookings |
| Unknown or harmful `sort` | `400` |

**Manual test**

1. On the API page, open **Get one of your bookings**.
2. Choose **Booking 1** and press **Execute**. The answer is `200`.
3. Choose **Booking 10002**. It belongs to user 2, so the answer is `404`.
4. Open **List your bookings** and choose the SQL injection example under `sort`. The answer is `400`.
5. Press **Authorize**, then **Logout**, and send any request. The answer is `401`. Reload the page to sign in again.

---

## Milestone 4: Make My Bookings fast

**Status:** Completed

**Goal:** The page opens quickly and typing stays smooth with more than 10,000 bookings.

**Test cases:** `list-bookings.test.ts` in `server/tests` and `my-bookings.test.tsx` in `web/tests`

| Case | Expected |
|---|---|
| 10,001 bookings | 50 bookings per page from 1 database query |
| Going through every page | Each booking appears once, newest first, even with equal times |
| Search | Upper and lower case match, and `&`, `%` and `_` are treated as text |
| Fast typing | One request, for the final text |
| Late answer to an old search | Ignored |
| No results, or an error | A clear message for each |

**Manual test**

1. Open the My Bookings page. 50 bookings appear with the driver's name and phone.
2. Press F12, open the **Network** tab, and quickly type `marina`. One new request is sent.
3. Search for `marina & co`. One booking appears.
4. Search for `xyzxyz`. The page says "No bookings found."

---

## Milestone 5: Design surge pricing

**Status:** Completed

**Goal:** Answer the seven design points from the PDF in [DESIGN.md](../../DESIGN.md). No code was needed.

**Checks**

- The SQL in the design was run on PostgreSQL.
- The Redis script, added in milestone 8, was run on Redis.

**Manual test:** Read the design and answer these questions.

| Question | Answer |
|---|---|
| A rider gets a price of 1,200. Surge goes up and they book after 90 seconds. What do they pay? | 1,200 |
| They book after 2 minutes. | They must see and confirm a new price |
| Redis is down. Can they still get a price? | Yes, from PostgreSQL |

---

## Milestone 6: Documents and final check

**Status:** Completed

**Goal:** Write the README, NOTES and PROMPTS files, and start the whole app with one Docker Compose command.

**Test cases:** A clean copy was installed and `npm run check` passed on it.

**Manual test**

1. Run `docker compose down`, then `docker compose up --build -d`.
2. Open the My Bookings page. It should work without any other step.
3. Run `docker compose exec server npm test`. All tests should pass.

---

## Milestone 7: Fix the first review

**Status:** Completed

**Goal:** Fix the points from the [first review](attachments/4-first-review.md).

**Test cases:** `database-setup.test.ts`, `config.test.ts`, `booking-access.test.ts` and `my-bookings.test.tsx`

| Change | Expected |
|---|---|
| Search index | Text that does not exist is found missing in under 1 ms of database time with 1,000,000 bookings |
| Previous and Next buttons | Never more than 50 rows on the page |
| Response check in the page | Wrong data shows an error, not a crash |
| Tokens | An expiry date and the `Bearer` word are required, and the secret is random |
| Setup | Existing data is never deleted, and migrations run once |

**Manual test**

1. Press **Next** and **Previous** on the My Bookings page. 50 different rows appear each time.
2. Book a seat on the API page, then run `docker compose down` and `docker compose up -d`. The booking is still there.

---

## Milestone 8: Fix the second review

**Status:** Completed

**Goal:** Fix the points from the [second review](attachments/5-second-review.md).

**Test cases:** `my-bookings.test.tsx`

| Change | Expected |
|---|---|
| Clearing a search | Goes back to the first page |
| Supported Node.js versions | `npm run check` passes on 22.22.2 and 24.15.0 |
| Design | Capacity is marked as an estimate, and old surge data has clear rules |

**Manual test**

1. Press **Next**, search for `marina & co`, then clear the search.
2. The first page appears and **Previous** is disabled.

---

## Milestone 9: Payment recovery in the design

**Status:** Completed

**Goal:** Explain what happens if the server stops after saving a trip but before charging the rider.

**Checks:** A small simulation stopped the payment at different moments. The old design left the trip waiting forever. The new design always finished, with one charge at most. The simulation is not part of this project.

**Manual test:** Read section 6 of [DESIGN.md](../../DESIGN.md). You should be able to say why sending the same charge again cannot charge the rider twice.

---

## Milestone 10: Try the API in the browser

**Status:** Completed

**Goal:** Let a reviewer send real API requests from a Swagger page, already signed in.

**Test cases:** `api-docs.test.ts` in `server/tests`

| Case | Expected |
|---|---|
| Routes on the page | Exactly the routes that exist |
| Fields on the page | Exactly the fields the API returns |
| Production build | Does not contain the page or the token |

**Manual test**

1. Open http://localhost:5173/docs.
2. Follow the table under "Try the API" in the [README](../../README.md#try-the-api).
