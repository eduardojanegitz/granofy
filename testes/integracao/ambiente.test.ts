import { afterEach, expect, test, vi } from "vitest";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
test("com o dono do banco na conexão, o app se recusa a abrir e não mostra a senha", async () => {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgresql://dono:segredo@host/banco");
  const { ambiente } = await import("@/servidor/ambiente");
  expect(ambiente).toThrow("Configuração inválida: DATABASE_URL");
  expect(ambiente).not.toThrow(/segredo/);
});
