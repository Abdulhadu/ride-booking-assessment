import { pool } from "../src/db.js";
import { resetSampleData, seedIfEmpty } from "./sample-data.js";

const SUMMARY = `Sample data added
  Ride 1: 1 seat left
  Ride 2: full
  Ride 3: 3 seats left
  User 1: 10,001 bookings (ids 1 to 10001)
  User 2: 1 booking (id 10002)`;

const reset = process.argv.includes("--reset");
if (reset && process.env.NODE_ENV === "production") {
  throw new Error("Refusing to delete data when NODE_ENV is production");
}

if (reset) {
  await resetSampleData(pool);
  console.log(SUMMARY);
} else {
  const seeded = await seedIfEmpty(pool);
  console.log(seeded ? SUMMARY : "The database already has data, so nothing was changed");
}
await pool.end();
