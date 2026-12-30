import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "testes/e2e", timeout: 30_000, workers: 1, reporter: "line",
  use: { baseURL: "http://localhost:3230", trace: "off", viewport: { width: 390, height: 844 } },
  webServer: { command: "node testes/e2e/servidor.mjs", url: "http://localhost:3230/offline.html", timeout: 60_000, gracefulShutdown: { signal: "SIGTERM", timeout: 5000 } },
});
