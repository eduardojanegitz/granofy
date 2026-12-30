/** Banco local de desenvolvimento, já migrado. Preenche o .env e fica aberto até Ctrl+C. */
import { execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import dotenv from "dotenv";
import { configureRole, writeEnv } from "./app-role.mjs";
import { startPostgres } from "./postgres-local.mjs";
const current = dotenv.config({ quiet: true }).parsed?.DIRECT_DATABASE_URL;
if (current && !current.includes("127.0.0.1")) { console.error("O .env já aponta para outro banco. Nada foi alterado."); process.exit(1); }
const pg = await startPostgres({ port: 54329, dataDir: join(tmpdir(), "granofy-data") });
execSync("npx prisma migrate deploy", { env: { ...process.env, DIRECT_DATABASE_URL: pg.url }, stdio: "inherit" });
writeEnv({ DIRECT_DATABASE_URL: pg.url, DATABASE_URL: await configureRole(pg.url) });
console.log("Banco local pronto na porta 54329. Ctrl+C encerra.");
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, async () => { await pg.stop(); process.exit(0); });
