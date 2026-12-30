import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import dotenv from "dotenv";
import pg from "pg";
import { expect, test } from "vitest";
import { iniciarPostgres } from "../../scripts/postgres-local.mjs";

test("preparo de produção: troca o dono pelo papel restrito, não mostra segredos e pode repetir", async () => {
  const banco = await iniciarPostgres({ porta: 54333 });
  const pasta = mkdtempSync(join(tmpdir(), "granofy-prod-"));
  const arquivo = join(pasta, "prod.env");
  try {
    writeFileSync(arquivo, `DATABASE_URL_DIRETA="${banco.url}"\nDATABASE_URL="${banco.url}"\nBETTER_AUTH_URL="https://granofy.vercel.app"\n`);
    const rodar = () => execSync("node scripts/preparar-producao.mjs", { env: { ...process.env, ARQUIVO_PRODUCAO: arquivo }, encoding: "utf8" });
    const saida = rodar();
    const primeiro = readFileSync(arquivo, "utf8");
    const env = dotenv.parse(primeiro);
    for (const k of ["DATABASE_URL", "BETTER_AUTH_SECRET", "CHAVE_CAMPOS"]) { expect(env[k]).toBeTruthy(); expect(saida).not.toContain(env[k]); }
    expect(rodar()).toContain("Nenhum segredo foi trocado");
    expect(readFileSync(arquivo, "utf8")).toBe(primeiro);
    const c = new pg.Client({ connectionString: env.DATABASE_URL });
    await c.connect();
    expect((await c.query("SELECT current_user::text papel")).rows).toEqual([{ papel: "granofy_app" }]);
    await expect(c.query("SELECT * FROM _prisma_migrations")).rejects.toThrow(/permission denied/);
    await c.end();
  } finally { await banco.parar(); rmSync(pasta, { recursive: true, force: true }); }
}, 60_000);
