# Ride booking

Riders book a seat on a ride and see their bookings. Built with Node.js, Express, TypeScript, PostgreSQL and React.

- [NOTES.md](NOTES.md): problems found, fixes, and how they were checked
- [DESIGN.md](DESIGN.md): surge pricing design
- [docs/ai/PROMPTS.md](docs/ai/PROMPTS.md): AI tools and every prompt
- [docs/ai/MILESTONES.md](docs/ai/MILESTONES.md): what was built in each step, and how to test it

There are two ways to run it. Use one at a time, because both use ports 3000 and 5173.

## Option 1: Docker Compose

You only need Docker Desktop. Run this from this folder:

```
docker compose up --build
```

This one command starts PostgreSQL, creates the tables and sample data, and starts the server and the website. It also signs you in as user 1, so there is no token or settings file to create.

When you see `Local: http://localhost:5173/`, open:

- http://localhost:5173 for the My Bookings page
- http://localhost:5173/docs to try the API in your browser

| Command | What it does |
|---|---|
| `docker compose up --build -d` | Starts everything in the background |
| `docker compose logs -f` | Shows what is happening |
| `docker compose exec server npm run test:concurrency` | Runs the last-seat test. The app must be running |
| `docker compose exec server npm test` | Runs all tests. The app must be running |
| `docker compose exec server npm run db:reset` | Deletes all data and adds the sample data again |
| `docker compose down` | Stops everything |
| `docker compose down -v` | Stops everything and deletes the database |

Your data stays when you stop and start the app. Sample data is only added to an empty database, and the secret that signs tokens is created on the first start. The sign-in works for 8 hours. After that, run `docker compose restart web`.

## Option 2: Run each part yourself

You need Docker Desktop or your own PostgreSQL 14 or newer, and one of these Node.js versions:

- 22.22.2 or a later 22 version
- 24.15 or a later 24 version
- 26 or newer

### Set up

1. Install the packages.

   ```
   npm install
   ```

2. Create the settings file.

   ```
   cp server/.env.example server/.env
   ```

   In the Windows Command Prompt, use `copy server\.env.example server\.env`.

3. Start only PostgreSQL.

   ```
   npm run db:up
   ```

   If you use your own PostgreSQL, skip this step. Create an empty database called `ride_booking` and put its address in `DATABASE_URL` in `server/.env`. The user in that address must own the database, because setup adds the `pg_trgm` and `btree_gin` extensions that come with PostgreSQL. To run the tests, the user also needs permission to create databases: `ALTER USER your_user CREATEDB;`

4. Create the signing secret, the tables and the sample data. If the database already has data, nothing is deleted.

   ```
   npm run db:setup
   ```

   To start again with new sample data, run `npm run db:reset`. This deletes all bookings.

5. Create a sign-in token for user 1.

   ```
   npm run token 1
   ```

   Create a file called `web/.env.local` and put the token in it:

   ```
   VITE_DEV_TOKEN=paste-the-token-here
   ```

   The token works for 8 hours. This is for local use only.

### Run

Open two terminals.

```
npm run dev:server
```
```
npm run dev:web
```

Then open http://localhost:5173 for the page, or http://localhost:5173/docs to try the API.

### Test

PostgreSQL must be running.

| Command | What it does |
|---|---|
| `npm run test:concurrency` | Sends 20 booking requests at once for the last seat |
| `npm test` | Runs all tests |
| `npm run check` | Checks formatting, code rules and types, then runs all tests and builds |

The tests create and use a separate database with `_test` at the end of its name, so they never change the sample data.

## Try the API

Open http://localhost:5173/docs while the app is running. This is a Swagger page, and you are already signed in as user 1. Open a request, choose an example, and press **Execute** to see the real answer.

| Try this | Example to choose | Answer |
|---|---|---|
| Book the last seat | Book a seat: Ride 1, press Execute twice | `201`, then `409` Ride is full |
| Open your own booking | Get a booking: Booking 1 | `200` |
| Open another person's booking | Get a booking: Booking 10002 | `404` |
| Search | List bookings: `marina & co` | One booking |
| SQL injection | List bookings: the `sort` example | `400` |
| No token | Press **Authorize**, then **Logout**, then send any request | `401` |

Bookings you make are saved, so rides 1 and 3 fill up. To start again, run `docker compose exec server npm run db:reset`, or `npm run db:reset` if you use Option 2.

The page is for local use only. It is not part of the production build. Its content comes from `server/openapi.json`, and a test checks that this file matches the real API.

### Use another tool, such as Postman or curl

The API address is `http://localhost:3000/api`. Every request needs the header `Authorization: Bearer <token>`. To get a token for user 1, run `docker compose exec server npm run token 1`, or `npm run token 1` if you use Option 2. Change the 1 to 2 to be user 2.

| Request | Result |
|---|---|
| `POST /api/rides/:rideId/book` with `{ "pickupAddress": "..." }` | Books one seat |
| `GET /api/bookings/:id` | One of your bookings |
| `GET /api/bookings?search=marina&sort=created_at&cursor=123` | 50 of your bookings, newest first. Use `nextCursor` from the last answer as `cursor` to get the next page |

## If something goes wrong

- **"Could not load bookings":** check that the server is running. The token may be old, so create a new one (step 5), or run `docker compose restart web` if you use Docker Compose.
- **`ECONNREFUSED` on port 5433:** PostgreSQL is not running. Run `npm run db:up`.
- **"Port is already allocated" or "address already in use":** the app is already running the other way. Stop that one first.
