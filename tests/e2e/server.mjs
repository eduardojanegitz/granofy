/** App de produção com banco descartável. Usa a build que já existe. */
import { execSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configureRole } from "../../scripts/app-role.mjs";
import { startPostgres } from "../../scripts/postgres-local.mjs";
// No Windows o encerramento é forçado: a limpeza acontece no início da próxima execução.
const dataDir = join(tmpdir(), "granofy-e2e-data");
rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
const pg = await startPostgres({ port: 54331, dataDir });
execSync("npx prisma migrate deploy", { env: { ...process.env, DIRECT_DATABASE_URL: pg.url }, stdio: "pipe" });
const secret = randomBytes(32).toString("base64");
const env = { ...process.env, DIRECT_DATABASE_URL: pg.url, DATABASE_URL: await configureRole(pg.url), BETTER_AUTH_URL: "http://localhost:3230", BETTER_AUTH_SECRET: secret,
  FIELD_ENCRYPTION_KEY: randomBytes(32).toString("base64"), GOOGLE_CLIENT_ID: "teste", GOOGLE_CLIENT_SECRET: "teste", ADMIN_EMAIL: "admin@exemplo.com" };
writeFileSync(join(tmpdir(), "granofy-e2e.json"), JSON.stringify({ url: pg.url, secret }), { mode: 0o600 });
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3230"], { env, stdio: "inherit" });
const shutdown = async () => { app.kill(); await pg.stop(); process.exit(0); };
process.on("SIGTERM", shutdown); process.on("SIGINT", shutdown); app.on("exit", shutdown);
