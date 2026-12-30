/** Banco local de desenvolvimento, já migrado. Preenche o .env e fica aberto até Ctrl+C. */
import { execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import dotenv from "dotenv";
import { configurarPapel, gravarNoEnv } from "./papel-do-app.mjs";
import { iniciarPostgres } from "./postgres-local.mjs";
const atual = dotenv.config({ quiet: true }).parsed?.DATABASE_URL_DIRETA;
if (atual && !atual.includes("127.0.0.1")) { console.error("O .env já aponta para outro banco. Nada foi alterado."); process.exit(1); }
const pg = await iniciarPostgres({ porta: 54329, dados: join(tmpdir(), "granofy-dados") });
execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL_DIRETA: pg.url }, stdio: "inherit" });
gravarNoEnv({ DATABASE_URL_DIRETA: pg.url, DATABASE_URL: await configurarPapel(pg.url) });
console.log("Banco local pronto na porta 54329. Ctrl+C encerra.");
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, async () => { await pg.parar(); process.exit(0); });
