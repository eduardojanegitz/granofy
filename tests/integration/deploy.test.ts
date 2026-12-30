import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import dotenv from "dotenv";
import pg from "pg";
import { expect, test } from "vitest";
import { startPostgres } from "../../scripts/postgres-local.mjs";

test("preparo de produção: troca o dono pelo papel restrito, não mostra segredos e pode repetir", async () => {
  const database = await startPostgres({ port: 54333 });
  const dir = mkdtempSync(join(tmpdir(), "granofy-prod-"));
  const file = join(dir, "prod.env");
  try {
    writeFileSync(file, `DIRECT_DATABASE_URL="${database.url}"\nDATABASE_URL="${database.url}"\nBETTER_AUTH_URL="https://granofy.vercel.app"\n`);
    const runScript = () => execSync("node scripts/prepare-deploy.mjs", { env: { ...process.env, DEPLOY_ENV_FILE: file }, encoding: "utf8" });
    const output = runScript();
    const first = readFileSync(file, "utf8");
    const env = dotenv.parse(first);
    for (const k of ["DATABASE_URL", "BETTER_AUTH_SECRET", "FIELD_ENCRYPTION_KEY"]) { expect(env[k]).toBeTruthy(); expect(output).not.toContain(env[k]); }
    expect(runScript()).toContain("Nenhum segredo foi trocado");
    expect(readFileSync(file, "utf8")).toBe(first);
    const c = new pg.Client({ connectionString: env.DATABASE_URL });
    await c.connect();
    expect((await c.query("SELECT current_user::text role")).rows).toEqual([{ role: "granofy_app" }]);
    await expect(c.query("SELECT * FROM _prisma_migrations")).rejects.toThrow(/permission denied/);
    await c.end();
  } finally { await database.stop(); rmSync(dir, { recursive: true, force: true }); }
}, 60_000);
