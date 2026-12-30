# Revised Ride Booking Assessment — Senior Review

**Verdict: Pass for the take-home.** The revised submission fixes the three reported ride-booking problems and addresses the two serious hidden bugs. Compared with the previous version, the revision materially improves setup safety, authentication, search performance, and the surge design. The candidate’s 

I reviewed the local ride-booking.zip, whose filename, size, and creation time matched the Library upload. All **68 files** extracted from the ZIP matched the local project source. I tested the running Compose app in **external Google Chrome**, then ran the extracted code against an isolated PostgreSQL database.

## Findings by section

| Section | Finding |
|---|---|
| Submission and setup | README and `package.json` advertise Node.js `22.12+`. The locked ESLint version requires **22.13+ on the Node 22 line**, so the advertised minimum does not cover the full `npm run check` path. |
| Concurrent booking | Last-seat concurrency, multi-seat concurrency, and rollback all passed. |
| Booking ownership | Own booking access passed. Cross-user access returned `404`, and list queries remained scoped to the signed-in user. |
| My Bookings performance and React | Chrome reproduced a pagination reset bug. After navigating to page 2, searching, and clearing the search, the unfiltered list returns to page 2 instead of starting at page 1. |
| Hidden bugs and security | JWT signatures and expiry are verified, the Bearer header is parsed strictly, and `sort` uses a fixed SQL allowlist. The previous fixed demo signing secret was replaced with a generated secret. |
| Surge pricing design | An unsupported benchmark claim and very narrow capacity margin after losing an API server. Ambiguity in the stale-data policy. Incomplete handling of an out-of-order Redis publish. |

## What passed in Chrome and PostgreSQL

| Check | Actual result |
|---|---|
| **20 simultaneous requests for 1 seat** | Across **3 fresh rides**, each run produced **1 success, 19 conflicts, 1 confirmed DB booking, and 0 seats left**. |
| **20 simultaneous requests for 3 seats** | **3 successes, 17 conflicts, 3 confirmed DB bookings, and 0 seats left**. |
| **Failed booking insert** | The transaction rolled back. The original seat remained available and no booking persisted. |
| **Owner access and sorting** | Through the manually started API and Vite proxy, own booking returned `200`, another user’s booking returned `404`, and unsupported sort returned `400`. |
| **My Bookings with 10,001 bookings for one user** | Chrome rendered **50 rows**. Next showed a different set of **50 rows**, and Previous returned to the original first page. The PostgreSQL integration test also passed for stable ordering across equal timestamps. |
| **Search in Chrome** | `MARINA` returned case-insensitive matches. `marina & co` returned **one correct row**. A no-match search displayed **No bookings found**. The search-clear pagination issue was reproduced separately. |
| **Search index** | PostgreSQL’s plan used `bookings_user_address_search_idx` for the no-match substring query. The measured execution time for that query was about **3.6 ms** on my fixture. |
| **React response and timing behavior** | **17 React tests passed**, including malformed API data, debounce, stale responses, pagination, empty results, and retry. |
| **Code checks** | Formatting, lint, TypeScript checks, and both builds passed on Node 24. PostgreSQL test runs passed **27 cases** across booking, concurrency, config and setup, plus **14 selected access/list cases** and **5 focused checks**. I also reran the README’s concurrency command directly. |

## README, NOTES, and package review

**README.** I verified `db:setup` on a fresh PostgreSQL database. A second run reported that migrations were current and sample data was preserved. `npm run token 1` generated a usable token, and `db:reset` reseeded only my isolated review database. I also started the backend in development mode and verified that the Vite frontend could proxy authenticated API calls. For the manual PostgreSQL option, the README should mention the privileges needed to install the two search extensions and create test databases. The **Node minimum version** is the concrete compatibility issue described above.

**Docker and clean install.** Compose configuration validation passed, and the already-running Compose app worked in Chrome. The review shell could not access the Docker engine for a fresh image rebuild. A separate offline clean install lacked a cached package, so the extracted source was tested with dependencies from the existing local install. A clean registry install, fresh Docker rebuild, and every Compose lifecycle command remain unverified.

**NOTES.** The core claims match the implementation and the tests I ran. Sample data no longer gets deleted on normal setup. The migration tests passed for upgrading the original schema while preserving bookings, concurrent migration startup, and rollback after a failed migration. The one-query first page, bounded rows, validated frontend response, and JWT changes are present. The **before/after timing numbers and the one-million-booking figures** are author-reported measurements. My query plan confirms the search index is used on the reviewed fixture, without independently reproducing those historical timings.

**Folder and code structure.** The ZIP is a clean source handoff. It contains the lockfile, setup docs, migrations, tests, and environment templates, with no `node_modules`, build output, generated signing secret, or local token file. The npm workspace layout suits the assessment. Routes are thin, booking rules are separated from HTTP handling, and transactions have a shared helper. React separates API validation, request state, and rendering. `PROMPTS.md` lists the tools and prompts, and the previous unfinished disclosure TODO is gone. **No folder-structure problem.**

## Remaining findings

### 1. Clearing a search restores an old cursor

**Chrome reproduction:** Open My Bookings → click **Next** → search for `marina & co` → clear the field. The unfiltered list returns to **page 2** with **Previous** enabled.

`web/src/hooks/use-bookings.ts` keeps the earlier cursor stack and derives the active stack by comparing the current search with the stored search. A different search temporarily starts at page 1. Returning to the original search reactivates the old cursor. This is a repeatable issue in the existing My Bookings flow.

### 2. Surge design is credible, but its capacity claim is overstated

The revised design covers all seven PDF prompts. The **two-minute signed quote**, rider and trip binding, unique quote ID, payment recovery, and Redis-independent verification of an issued quote make the booking path clearer than in the previous version.

- **Capacity evidence.** `DESIGN.md` says a prototype achieved **1,700 quotes/sec per process** with a **22 ms p99**. The ZIP contains no prototype, workload definition, or output that verifies those numbers. The PDF asks for a capacity plan, so the missing prototype is fine. The problem is presenting the result as tested evidence. Also, three surviving processes at 1,700 each give **5,100 quotes/sec**, leaving only **2% headroom** over the 5,000 target.
- **Freshness policy.** The design describes roughly **12-second** data age and says PostgreSQL fallback is as fresh as Redis, while allowing new quotes until the snapshot is **60 seconds** old. It should explicitly distinguish healthy refresh behavior from degraded pricing when the worker or publication path falls behind.
- **Snapshot ordering.** Publishing the entire snapshot to one Redis key prevents a partial snapshot. The document says API instances only accept increasing `run_id` values, which protects instances that already saw a newer version. It leaves open whether Redis itself rejects an older delayed publish and what a newly started API instance does if its first read sees that older version.

## Final decision

**Pass the take-home.** I found no reproduced failure of the required seat-booking guarantee or booking ownership rule. The large-account search and bounded rendering work. The remaining app defect is the **search-clear pagination behavior**, and the remaining design points concern the PDF’s **5,000 requests/sec** and **freshness** requirements.

For the final walkthrough, the strongest checks are to have the candidate make the **search-reset change live** and explain how the surge system handles an **older snapshot published after a newer one**. Both come directly from this submission.
