import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  const { API_URL = "http://127.0.0.1:3000" } = loadEnv(
    mode,
    import.meta.dirname,
    "API_",
  );

  return {
    plugins: [react()],
    server: { proxy: { "/api": API_URL } },
    test: { environment: "jsdom" },
  };
});
