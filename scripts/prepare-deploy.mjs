/**
 * Prepara o banco de produção a partir do .env.deploy: aplica as migrações, cria a senha
 * do papel restrito e gera os segredos que faltam. Pode repetir: não troca o que já existe.
 */
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import dotenv from "dotenv";
import { configureRole, writeEnv } from "./app-role.mjs";

const FILE = process.env.DEPLOY_ENV_FILE ?? ".env.deploy";
const stop = (m) => { console.error(m); process.exit(1); };
if (!existsSync(FILE)) stop(`Falta o arquivo ${FILE}. Copie o .env.example com esse nome e preencha.`);
const env = dotenv.parse(readFileSync(FILE));
if (!env.DIRECT_DATABASE_URL) stop(`Preencha DIRECT_DATABASE_URL no ${FILE}.`);
if (env.DIRECT_DATABASE_URL.includes("-pooler")) stop('DIRECT_DATABASE_URL precisa ser a conexão direta. No Neon, desligue "Connection pooling" antes de copiar.');
try {
  execSync("npx prisma migrate deploy", { env: { ...process.env, DIRECT_DATABASE_URL: env.DIRECT_DATABASE_URL }, stdio: "pipe" });
} catch (e) {
  stop(`As migrações falharam:\n${String(e.stderr ?? e).replace(/postgres(ql)?:\/\/\S+/g, "[conexão]")}`);
}
const added = {};
// O dono do banco ignora o isolamento entre usuários: o app só pode usar o papel restrito.
const dbUser = (() => { try { return new URL(env.DATABASE_URL).username; } catch { return null; } })();
if (dbUser !== "granofy_app") added.DATABASE_URL = await configureRole(env.DIRECT_DATABASE_URL);
for (const k of ["BETTER_AUTH_SECRET", "FIELD_ENCRYPTION_KEY"]) if (!env[k]) added[k] = randomBytes(32).toString("base64");
writeEnv(added, FILE);
const final = { ...env, ...added };
const missingKeys = ["BETTER_AUTH_URL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "ADMIN_EMAIL"].filter((k) => !final[k]);
console.log(`Banco pronto. ${Object.keys(added).length ? `Preenchidos no ${FILE}: ${Object.keys(added).join(", ")}.` : "Nenhum segredo foi trocado."}`);
if (final.BETTER_AUTH_URL?.includes("localhost")) console.log("Atenção: BETTER_AUTH_URL ainda aponta para localhost.");
if (missingKeys.length) console.log(`Ainda falta preencher: ${missingKeys.join(", ")}.`);
