import { readdir, readFile } from "node:fs/promises";
import type { Pool } from "pg";
import { withTransaction } from "../src/transaction.js";

const MIGRATIONS = new URL("../migrations/", import.meta.url);
const MIGRATION_LOCK = 4_201_001;

export function runMigrations(pool: Pool, directory = MIGRATIONS): Promise<string[]> {
  return withTransaction(pool, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock($1)", [MIGRATION_LOCK]);
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)",
    );
    const { rows } = await client.query<{ name: string }>(
      "SELECT name FROM schema_migrations",
    );
    const applied = new Set(rows.map((row) => row.name));
    const files = (await readdir(directory))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    const pending = files.filter((file) => !applied.has(file));

    for (const file of pending) {
      await client.query(await readFile(new URL(file, directory), "utf8"));
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    }
    return pending;
  });
}
