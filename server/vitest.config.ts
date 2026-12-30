import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const env = loadEnv("test", import.meta.dirname, "");
const testDatabaseUrl = new URL(
  env.DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5433/ride_booking",
);
testDatabaseUrl.pathname += "_test";

export default defineConfig({
  test: {
    globalSetup: "tests/global-setup.ts",
    env: {
      DATABASE_URL: testDatabaseUrl.href,
      JWT_SECRET: "test-secret-that-is-at-least-32-characters",
    },
  },
});
