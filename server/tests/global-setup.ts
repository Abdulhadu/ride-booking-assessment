import pg from "pg";
import type { TestProject } from "vitest/node";
import { runMigrations } from "../scripts/run-migrations.js";
import { createDatabaseIfMissing } from "./databases.js";

export default async function setup(project: TestProject) {
  const connectionString = project.config.env.DATABASE_URL ?? "";
  await createDatabaseIfMissing(connectionString);
  const pool = new pg.Pool({ connectionString });
  try {
    await runMigrations(pool);
  } finally {
    await pool.end();
  }
}
