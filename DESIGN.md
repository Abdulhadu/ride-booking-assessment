# Surge pricing API

**Main idea.** A quote is a signed token that the rider's app holds. So 5,000 quotes per second need no database writes, and a Redis outage cannot break a price already shown.

```mermaid
flowchart LR
  App[Rider app] -->|get price, book| API[8 API servers<br/>zones and surge in memory]
  API -->|every 2 s| Redis[(Redis<br/>1 snapshot key)]
  API -->|trips, surge fallback| PG[(PostgreSQL)]
  Worker[Surge worker<br/>every 10 s] -->|1. save| PG
  Worker -->|2. publish if newer| Redis
```

## 1. API

**`POST /api/price-quotes`**

```json
{ "pickup": { "lat": 33.6844, "lng": 73.0479 }, "dropoff": { "lat": 33.7294, "lng": 73.0931 } }
```
```json
{ "quoteToken": "eyJhbGciOi...", "amount": 1200, "currency": "PKR",
  "surgeMultiplier": 1.2, "expiresAt": "2026-12-29T10:02:00Z" }
```

**`POST /api/trips`** with `{ "quoteToken": "eyJhbGciOi..." }`. Price and addresses come from the token.

```json
{ "id": 981, "status": "confirmed", "amount": 1200, "currency": "PKR" }
```

| Response | When | Rider sees |
|---|---|---|
| `201` | Booked and paid | The price they were shown |
| `202`, `pending_payment` | The payment answer is late | "Confirming your payment" |
| `200` | Same quote sent again | The same trip and its current status |
| `402` | Payment refused | "Payment failed", then a new price |
| `410` | Quote older than 2 minutes | "Price expired", then a new price to confirm |
| `400` | Edited token or another rider's token | "Please get a new price" |
| `422` / `503` | Outside our zones / no recent surge data | "Not served yet" / "Prices are temporarily unavailable" |

## 2. Database

```sql
CREATE TABLE cities (id SERIAL PRIMARY KEY, currency CHAR(3) NOT NULL,
  base_fare INT NOT NULL, fare_per_km INT NOT NULL);
CREATE TABLE zones (id SERIAL PRIMARY KEY, city_id INT NOT NULL REFERENCES cities(id));
CREATE TABLE zone_cells (h3_cell TEXT PRIMARY KEY, zone_id INT NOT NULL REFERENCES zones(id));
CREATE TABLE zone_surge (zone_id INT PRIMARY KEY REFERENCES zones(id), run_id BIGINT NOT NULL,
  multiplier NUMERIC(3,2) NOT NULL, calculated_at TIMESTAMPTZ NOT NULL);
CREATE TABLE driver_status (driver_id INT PRIMARY KEY REFERENCES drivers(id),
  zone_id INT REFERENCES zones(id), available BOOLEAN NOT NULL, last_seen_at TIMESTAMPTZ NOT NULL);
CREATE TABLE trips (id SERIAL PRIMARY KEY, rider_id INT NOT NULL, quote_id UUID NOT NULL UNIQUE,
  payment_method_id TEXT NOT NULL,
  zone_id INT NOT NULL REFERENCES zones(id), pickup JSONB NOT NULL, dropoff JSONB NOT NULL,
  amount INT NOT NULL CHECK (amount > 0), currency CHAR(3) NOT NULL,
  surge_multiplier NUMERIC(3,2) NOT NULL, quoted_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending_payment', 'confirmed', 'payment_failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX trips_demand_idx ON trips (created_at, zone_id, rider_id);
CREATE INDEX trips_rider_newest_idx ON trips (rider_id, created_at DESC, id DESC);
CREATE INDEX trips_unpaid_idx ON trips (created_at) WHERE status = 'pending_payment';
```

`UNIQUE (quote_id)` stops double booking. The indexes serve the worker, trip history and payment recovery, in that order.

**Finding the zone.** Each zone is a group of small hexagons from the H3 library, which turns a location into a cell ID with no database call. Every cell is in one zone, so borders cannot overlap. Servers keep the roughly 30,000 cells in memory and reload them every minute in one swap.

## 3. The multiplier, every 10 seconds

**Demand** is different riders who requested a trip in the last 5 minutes. Price checks do not count, or moving a pin would raise the price. **Supply** is available drivers seen in the last 30 seconds.

```ts
const target = demand < 3 ? 1 : clamp(1 + 0.25 * (demand / Math.max(drivers, 1) - 1), 1, 3);
const next = previous + clamp(target - previous, -0.3, 0.3);
```

1. The worker takes a PostgreSQL lock. A standby takes over if it stops. A run is cancelled after 8 seconds, so runs never overlap.
2. It saves all rows with the next `run_id` in one transaction. **PostgreSQL is the source of truth.**
3. It publishes the whole snapshot (about 15 KB) to one Redis key, so nobody reads half of it.

**Late publishes.** A paused worker could publish run 41 after run 42. This Redis script refuses it, checking and writing in one step:

```lua
local current = tonumber(redis.call('HGET', KEYS[1], 'run_id') or '0')
if tonumber(ARGV[1]) <= current then return 0 end
redis.call('HSET', KEYS[1], 'run_id', ARGV[1], 'snapshot', ARGV[2])
return 1
```

API servers also ignore any `run_id` that is not higher than their own. A new server loads `zone_surge` from PostgreSQL before taking traffic, so an old run in Redis cannot mislead it.

## 4. Serving 5,000 requests per second

Price requests make **no network call**: login check, zone, fare, rate limit and signing all use memory.

- **Size (an estimate, not a test result):** I plan for 1,000 quotes per second on a one-core server and start with **8 servers**. With one lost, 7,000 is 40% above the peak. With two lost, 6,000 is 20% above it.
- **Proof needed before launch:** one server must hold 1,500 per second for 10 minutes, under 70% CPU, with 99% of answers within 100 ms. Then all 8 must hold 5,000 per second while one is stopped. If either fails, we add servers.
- **Storage load:** Redis gets 4 reads per second and PostgreSQL gets no quote traffic. Saving every quote would mean 18 million rows an hour, so we accept having no history of unbooked ones.
- The app waits 300 ms after the pin stops. Each server allows a rider 5 quotes per second, then answers `429`.

## 5. Failures and old data

Servers check the age of `calculated_at`, wherever the data came from:

| State | Age | New quotes |
|---|---|---|
| **Healthy** | Up to 15 s | Normal. Usually at most 12 s. |
| **Degraded** | 15 to 60 s | The worker is late. We quote with the last multipliers and alert the team. Riders still pay what they see. |
| **Stopped** | Over 60 s | `503`. Too many missed runs. |

At 15 seconds a server reads `zone_surge` instead of Redis. If only publishing failed, that data is new and the state is healthy again. Quotes already given can be booked in every state.

**Redis is down for 5 minutes at peak.** The worker does not need Redis, so prices stay healthy.

- **Rider with a valid quote:** nothing changes. They book and pay exactly that price.
- **Rider who wants a new quote:** still works. Servers read `zone_surge` every 2 seconds instead.
- **Rider with an expired quote:** `410`. They see a new price and must confirm it.

## 6. Price lock, abuse and payment

- The token holds quote ID, rider, pickup, dropoff, zone, amount, currency, multiplier and expiry, signed with a key used only for quotes. Any edit breaks it, and the rider must match the signed-in user.
- The server checks signature, rider, **existing trip for this quote**, then expiry. A retry at 2:05 still finds its trip.
- **Payment:** the trip is saved as `pending_payment` with everything needed to charge it, then charged with the trip ID as the idempotency key. On a timeout the rider gets `202`. A failed payment uses up the quote.
- **API crash or timeout during payment:** every 10 seconds, a job on every server finds trips still pending after 10 seconds and **sends the same charge again with the same key**. If the first charge was never sent, this one charges the rider. If it was, the provider returns the first result. Either way there is one charge at most.
- **No answer for 5 minutes:** the job alerts us and asks the provider to cancel that key. The trip becomes `payment_failed` only when the cancel is confirmed, or `confirmed` if it was already paid.
- Drivers are sent only for `confirmed` trips, read from the database, so a crash after payment loses nothing.
- **Several valid quotes:** each price is promised for its own 2 minutes, so a rider may use an earlier, cheaper one. They were shown that price, and the signature stops them paying less than it.

## 7. Not in the first version

- **Surge prediction:** needs real data first. The formula numbers are starting guesses.
- **Road distance:** a route service at this volume is costly. V1 uses straight-line distance × 1.3.

**Assumptions:** trips are on demand, separate from Task 1 seats. Amounts are whole rupees. Riders have a saved payment method, and the provider supports idempotency keys and cancelling. Driver apps already send location and availability. Server clocks are synchronised.
