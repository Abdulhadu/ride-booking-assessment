import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const { JWT_SECRET, JWT_SECRET_FILE } = process.env;

if (!JWT_SECRET && JWT_SECRET_FILE && !existsSync(JWT_SECRET_FILE)) {
  await mkdir(dirname(JWT_SECRET_FILE), { recursive: true });
  await writeFile(JWT_SECRET_FILE, randomBytes(32).toString("hex"), {
    flag: "wx",
    mode: 0o600,
  });
  console.log("Created a new signing secret");
}
