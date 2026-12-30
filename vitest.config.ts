import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)), "server-only": fileURLToPath(new URL("./tests/empty.ts", import.meta.url)) };
export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unit", include: ["src/**/*.test.ts"] } },
      { resolve: { alias }, test: { name: "production", include: ["tests/integration/deploy.test.ts"] } },
      { resolve: { alias }, test: { name: "integration", include: ["tests/integration/*.test.ts"], exclude: ["tests/integration/deploy.test.ts"], globalSetup: "tests/global-setup.ts", fileParallelism: false, testTimeout: 15_000 } },
    ],
  },
});
