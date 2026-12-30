import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const run = promisify(execFile);
const serverFolder = fileURLToPath(new URL("..", import.meta.url));

let folder: string;
let secretFile: string;

const createSecret = () =>
  run(process.execPath, ["--import", "tsx", "scripts/create-secret.ts"], {
    cwd: serverFolder,
    env: { ...process.env, JWT_SECRET: "", JWT_SECRET_FILE: secretFile },
  });

const loadConfig = async () => (await import("../src/config.js")).config;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "secret-"));
  secretFile = join(folder, "nested", "jwt-secret");
  vi.resetModules();
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(folder, { recursive: true });
});

test("setup creates a random signing secret once and the server reads it", async () => {
  await createSecret();
  const secret = await readFile(secretFile, "utf8");
  await createSecret();

  vi.stubEnv("JWT_SECRET", "");
  vi.stubEnv("JWT_SECRET_FILE", secretFile);

  expect(secret.length).toBeGreaterThanOrEqual(64);
  expect(await readFile(secretFile, "utf8")).toBe(secret);
  expect((await loadConfig()).jwtSecret).toBe(secret);
});

test.for(["", "too-short"])(
  "the server does not start with the secret %o",
  async (secret) => {
    vi.stubEnv("JWT_SECRET", secret);
    vi.stubEnv("JWT_SECRET_FILE", "");

    await expect(loadConfig()).rejects.toThrow("JWT_SECRET");
  },
);
