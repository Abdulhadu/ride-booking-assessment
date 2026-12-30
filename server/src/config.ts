import { readFileSync } from "node:fs";
import { z } from "zod";

const environment = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
});

function readJwtSecret() {
  const { JWT_SECRET, JWT_SECRET_FILE } = process.env;
  if (JWT_SECRET || !JWT_SECRET_FILE) return JWT_SECRET;
  return readFileSync(JWT_SECRET_FILE, "utf8");
}

const env = environment.parse({ ...process.env, JWT_SECRET: readJwtSecret() });

export const config = {
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  jwtSecret: env.JWT_SECRET,
};
