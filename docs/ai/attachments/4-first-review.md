# Ride Booking Assessment — Senior Review


I manually tested the running app in **external Google Chrome**, ran independent HTTP checks against **real PostgreSQL**, and reviewed the TypeScript, SQL, tests, Docker configuration, and design against the assessment PDF. I used isolated databases for the automated and independent API checks.

## 1. Findings by section

| Section | Finding |
|---|---|
| Submission and setup | Delivery hygiene. The reviewed folder contains `node_modules`, `dist`, and local environment files. `PROMPTS.md` still contains a TODO to confirm and add any earlier AI prompts. |
| Concurrent seat booking | The last-seat test, three-seat test, and failed-insert rollback passed against PostgreSQL. |
| Booking ownership | Own bookings returned `200`, another user’s booking returned `404`, and list queries remained user-scoped. |
| My Bookings performance and React | Scan cost on rare or no-match substring searches, cumulative DOM growth when loading more pages, and trusting API response shape with a TypeScript assertion. |
| Hidden bugs and security | JWT configuration and claim validation gaps. Signature verification and the SQL sort allowlist are implemented. The remaining concerns are detailed below. |
| Surge pricing design | Schema and zone lookup, refresh and publication semantics, peak capacity evidence, Redis fallback freshness, and price-lock and payment lifecycle detail. |

## 2. What passed when I ran it

| Case | Observed result | Verification |
|---|---|---|
| **BOOK-02 — 1 seat, 20 parallel requests** | Across **3 fresh rides**, each run produced **1 success, 19 conflicts, 1 confirmed DB booking, and 0 seats left**. | Automated integration test against PostgreSQL |
| **Concurrency — 3 seats, 20 requests** | **3 successes, 17 conflicts, 3 confirmed DB bookings, and 0 seats left**. | Automated integration test against PostgreSQL |
| **BOOK-01/03/04/05 — Normal booking, full ride, missing ride, insert failure** | Correct booking persisted on success. Full ride returned `409`, missing ride returned `404`, and a forced insert failure left the original seat available with zero confirmed bookings. | Automated integration tests against PostgreSQL |
| **ACCESS-01/02/03/04 — Own, other user’s, and missing booking** | User A’s own booking returned `200`. User A requesting User B’s booking returned `404`. User B requesting that same booking returned `200`. A missing booking also returned `404`. | Independent HTTP requests and integration tests |
| **ACCESS-05/06 — List isolation** | Search returned only the authenticated user’s matching bookings, including where another user had a matching address. | Independent HTTP requests and integration tests |
| **AUTH-01/02/03 — Missing, malformed, and expired auth** | Selected integration cases passed. The independent unauthenticated list request also returned `401`. | HTTP and integration tests |
| **LIST-01/02 — Large account and driver lookup** | My fixture had **210,002 total bookings**, including **10,001 for one user**. The first response returned **50 bookings in 23 ms**, about **9.85 KB**, locally. The query-count test passed and driver name and phone were correct. | Independent HTTP, PostgreSQL integration tests, and Chrome |
| **LIST-03/04/05 — Ordering, search, and empty state** | Newest-first and equal-timestamp pagination tests passed. In Chrome, `MARINA` matched mixed-case results, `marina & co` found **Marina & Co Tower**, and a no-match search displayed **No bookings found.** Clearing search restored the list. | Chrome and integration tests |
| **LIST-06/07 — Typing and stale responses** | Typing `marina` in Chrome produced the final matching results. The React tests confirmed rapid typing sends the settled search and a late response cannot replace newer results. | Chrome and React tests |
| **Load more and API error handling** | Chrome went from **50 to 100 displayed rows**. Independent HTTP requests found **zero overlap** across the first two pages. React tests confirmed retry behavior and that a failed next page preserves existing rows. | Chrome, independent HTTP, and React tests |
| **LIST-08 — Sort validation** | `sort=created_at` worked. An unsupported sort returned `400`. Code review confirmed that `ORDER BY` uses a fixed mapping. | Independent HTTP and source review |

**Run summary:** **34 server tests and 9 React tests passed**. Formatting, lint, TypeScript checks, and both builds passed. I ran a selected test set, with **10 server cases skipped**. The wrong-signature assertion was reviewed in source. I tested the existing Compose-served app in Chrome and validated the Compose configuration. A clean Docker image rebuild was outside the verified results because the shell could not access the Docker engine. The localhost timings are single-environment observations.

## 3. Folder structure and code quality

**The folder structure is professional for a take-home of this size.** Root npm workspaces and a single lockfile make `server` and `web` easy to run together. The backend separates HTTP routes, booking logic, validation, migrations, and integration tests. The frontend separates the page, API calls, hooks, and row rendering. Strict TypeScript and separate build configuration support maintainability. The biggest issues are in **delivery and lifecycle behavior**.

| Finding | Evidence and impact |
|---|---|
| **Generated files and local config in the reviewed folder** | `node_modules`, compiled `dist`, `server/.env`, and `web/.env.local` are present. The server `.env` matched its example template byte-for-byte. `.gitignore` and `.dockerignore` already exclude those files where applicable. The concern is whether the handoff is a clean source export, especially if delivered as a ZIP. |
| **Compose setup automatically reseeds** | `docker-compose.yml` runs `db:setup`, which runs `server/scripts/seed.ts`. The seed truncates `bookings`, `rides`, and `drivers` and resets IDs. The README discloses the reset. It works for a disposable demo, but putting it in normal startup creates a data-loss path if that setup job is rerun against a database someone expects to keep. |
| **Migration runner is written around a clean demo database** | `001_initial_schema.sql` creates the starter tables. A populated starter DB with those tables and no migration history will conflict with that initial migration. `run-migrations.ts` reads applied migrations before executing them and has no migration lock or explicit failed-transaction rollback in the runner. Fresh setup and migrations passed. The upgrade and parallel-start paths are code-review findings. |
| **Small coupling between validation and DB code** | `bookings/input.ts` imports sort metadata from `find-bookings.ts`, which also imports the DB pool. The sort contract is simple enough that validation could use it without loading the persistence module. Minor maintainability issue. |
| **Submission changed the list response contract** | `GET /bookings` now returns `{ bookings, nextCursor }`. The React client was updated and the change is documented. Inside this repo the contract works. A real rollout would need to account for any existing consumers of the old array response. |

### Backend and security

- **Booking transaction is the strongest part.** `book-seat.ts` conditionally decrements the seat count and inserts the booking in the same transaction. `db.ts` keeps those queries on the same checked-out client, rolls back on failure, and releases the client. PostgreSQL also enforces `seats_left >= 0`. The integration tests assert database state as well as HTTP status codes.
- **Ownership is enforced where it matters.** Detail queries scope both booking ID and user ID. List and cursor lookups also scope to the signed-in user. User identity for a new booking comes from authenticated context. That closes the reported cross-user access issue in the reviewed handlers.
- **The two serious hidden bugs were addressed.** `auth.ts` verifies signatures and restricts the algorithm. `find-bookings.ts` parameterizes values and inserts only a fixed sort expression. Express 5, Zod validation, and centralized error handling also improve the bad-input and DB-error paths.
- **JWT handling still has production gaps.** `auth.ts` removes the `Bearer ` text rather than strictly parsing the authorization scheme, and a signed token without `exp` is accepted. `docker-compose.yml` supplies a fixed demo signing secret. Compose binds the exposed ports to loopback, so I treated the fixed secret as a deployment risk if that configuration is reused. The signature-validation fix itself is correct.
- **Retry behavior is separate from the last-seat race.** A retried Task 1 booking request can consume another seat if capacity remains. The candidate documented this, along with the behavior for rides that already departed. The PDF does not require Task 1 idempotency or define a departure cutoff, so these are notes only.

### PostgreSQL performance and React

- **The main optimization works.** One joined query replaces the per-booking driver lookups. The API limits each page to 50 results and uses `(user_id, created_at DESC, id DESC)` with a stable tie-breaker. React debounces input for 300 ms, cancels old requests, uses stable row IDs, and preserves server ordering.
- **Search still has an expensive path.** `find-bookings.ts` uses `ILIKE '%term%'`. The composite index helps find the user’s rows in order, but it does not index the substring itself. A rare or absent match can require inspecting much of that user’s history. My no-match request took **11 ms** on the fixture, so this is a **scale limitation**, with no observed failure at 10,001 rows.
- **Page size and DOM size are different.** `use-bookings.ts` appends every loaded page to React state and the page renders all accumulated rows. The initial render is bounded. Repeated **Load more** can eventually bring back the large DOM and growing memory use.
- **The response type is asserted rather than checked.** `web/src/api/bookings.ts` checks `response.ok`, then casts the JSON to `BookingPage`. A malformed `200` response can still break rendering. The tested `500` and empty-list paths work. Separately, I confirmed an unknown numeric cursor returns **`200` with an empty page**, which the client cannot distinguish from a genuine end of results. I recorded this as an API edge case.

## 4. Surge pricing design

The design covers all seven PDF prompts. Its strongest decision is using a signed, rider-bound quote to keep the quoted amount authoritative while avoiding a database write for each price request. It also explains what a rider sees with a valid quote, an expired quote, or a new quote during a Redis outage. Task 2 was assessed as a **written design**.

| Area | Senior review |
|---|---|
| API examples | Quote and booking request/response examples are clear. The design names the rider-visible states for expired or invalid quotes and temporary unavailability. |
| Schema and indexes | `UNIQUE (quote_id)` protects against duplicate trip creation, and trips store the quoted amount and currency. The design stores zone boundaries as JSONB but leaves the hot-path lookup algorithm, boundary handling, and zone-data refresh unspecified. |
| 10-second recalculation | The demand and supply windows, multiplier bounds, smoothing, and single-worker intent are explained. There is a gap between saving PostgreSQL state and publishing Redis snapshots. The design does not specify how a failed, delayed, or partial publish is detected and reconciled. |
| 5,000 requests/sec | The in-memory quote path is credible and avoids per-quote DB writes. The signing microbenchmark measures only one part of the request. Four servers is an initial estimate. End-to-end capacity depends on zone lookup, auth, rate limiting and request latency under load. |
| Redis down at peak | Valid quotes can be checked independently of Redis, and new quotes use a PostgreSQL snapshot fallback. With both the worker and fallback polling on 10-second schedules, the newest computed snapshot may take nearly another poll interval to reach an API server. The design also needs a clear freshness rule when PostgreSQL is reachable but the worker has stopped updating the table. |
| Price lock and abuse prevention | The signed quote binds the rider, trip inputs, amount, currency and expiry. Quote uniqueness and payment idempotency are good decisions. The design needs to define what happens when a trip is saved but payment times out, including what a retry sees while payment is still pending. It should also clarify whether selecting an earlier, cheaper valid quote satisfies the product’s rule when a newer quote has since been displayed. |
| V1 scope | Deferred features and assumptions are explicit. The road-distance approximation and unbooked-quote storage trade-offs are explained. |
