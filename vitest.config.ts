import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)), "server-only": fileURLToPath(new URL("./testes/vazio.ts", import.meta.url)) };
export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unidade", include: ["src/**/*.test.ts"] } },
      { resolve: { alias }, test: { name: "producao", include: ["testes/integracao/producao.test.ts"] } },
      { resolve: { alias }, test: { name: "integracao", include: ["testes/integracao/*.test.ts"], exclude: ["testes/integracao/producao.test.ts"], globalSetup: "testes/preparar.ts", fileParallelism: false, testTimeout: 15_000 } },
    ],
  },
});
