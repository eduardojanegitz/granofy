/** App de produção com banco descartável. Usa a build que já existe. */
import { execSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configurarPapel } from "../../scripts/papel-do-app.mjs";
import { iniciarPostgres } from "../../scripts/postgres-local.mjs";
// No Windows o encerramento é forçado: a limpeza acontece no início da próxima execução.
const dados = join(tmpdir(), "granofy-e2e-dados");
rmSync(dados, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
const pg = await iniciarPostgres({ porta: 54331, dados });
execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL_DIRETA: pg.url }, stdio: "pipe" });
const segredo = randomBytes(32).toString("base64");
const env = { ...process.env, DATABASE_URL_DIRETA: pg.url, DATABASE_URL: await configurarPapel(pg.url), BETTER_AUTH_URL: "http://localhost:3230", BETTER_AUTH_SECRET: segredo,
  CHAVE_CAMPOS: randomBytes(32).toString("base64"), GOOGLE_CLIENT_ID: "teste", GOOGLE_CLIENT_SECRET: "teste", ADMIN_EMAIL: "admin@exemplo.com" };
writeFileSync(join(tmpdir(), "granofy-e2e.json"), JSON.stringify({ url: pg.url, segredo }), { mode: 0o600 });
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3230"], { env, stdio: "inherit" });
const fim = async () => { app.kill(); await pg.parar(); process.exit(0); };
process.on("SIGTERM", fim); process.on("SIGINT", fim); app.on("exit", fim);
