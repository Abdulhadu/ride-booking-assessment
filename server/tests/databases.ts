import pg from "pg";

async function asAdmin(databaseUrl: string, work: (client: pg.Client) => Promise<void>) {
  const adminUrl = new URL(databaseUrl);
  adminUrl.pathname = "/postgres";
  const client = new pg.Client({ connectionString: adminUrl.href });
  await client.connect();
  try {
    await work(client);
  } finally {
    await client.end();
  }
}

const databaseName = (databaseUrl: string) => new URL(databaseUrl).pathname.slice(1);

export function createDatabaseIfMissing(databaseUrl: string) {
  return asAdmin(databaseUrl, async (client) => {
    const name = databaseName(databaseUrl);
    const existing = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [
      name,
    ]);
    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
    }
  });
}

export function dropDatabase(databaseUrl: string) {
  return asAdmin(databaseUrl, async (client) => {
    const name = client.escapeIdentifier(databaseName(databaseUrl));
    await client.query(`DROP DATABASE IF EXISTS ${name}`);
  });
}
