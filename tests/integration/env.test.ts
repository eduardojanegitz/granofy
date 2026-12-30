import { afterEach, expect, test, vi } from "vitest";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
test("com o dono do banco na conexão, o app se recusa a abrir e não mostra a senha", async () => {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgresql://owner:segredo@host/banco");
  const { getEnv } = await import("@/server/env");
  expect(getEnv).toThrow("Configuração inválida: DATABASE_URL");
  expect(getEnv).not.toThrow(/segredo/);
});
