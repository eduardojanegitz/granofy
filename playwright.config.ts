import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e", timeout: 30_000, workers: 1, reporter: "line",
  use: { baseURL: "http://localhost:3230", trace: "off", viewport: { width: 390, height: 844 } },
  webServer: { command: "node tests/e2e/server.mjs", url: "http://localhost:3230/offline.html", timeout: 60_000, gracefulShutdown: { signal: "SIGTERM", timeout: 5000 } },
});
