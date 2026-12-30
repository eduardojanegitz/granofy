/**
 * Prepara o banco de produção a partir do .env.producao: aplica as migrações, cria a senha
 * do papel restrito e gera os segredos que faltam. Pode repetir: não troca o que já existe.
 */
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import dotenv from "dotenv";
import { configurarPapel, gravarNoEnv } from "./papel-do-app.mjs";

const ARQUIVO = process.env.ARQUIVO_PRODUCAO ?? ".env.producao";
const parar = (m) => { console.error(m); process.exit(1); };
if (!existsSync(ARQUIVO)) parar(`Falta o arquivo ${ARQUIVO}. Copie o .env.example com esse nome e preencha.`);
const env = dotenv.parse(readFileSync(ARQUIVO));
if (!env.DATABASE_URL_DIRETA) parar(`Preencha DATABASE_URL_DIRETA no ${ARQUIVO}.`);
if (env.DATABASE_URL_DIRETA.includes("-pooler")) parar('DATABASE_URL_DIRETA precisa ser a conexão direta. No Neon, desligue "Connection pooling" antes de copiar.');
try {
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL_DIRETA: env.DATABASE_URL_DIRETA }, stdio: "pipe" });
} catch (e) {
  parar(`As migrações falharam:\n${String(e.stderr ?? e).replace(/postgres(ql)?:\/\/\S+/g, "[conexão]")}`);
}
const novos = {};
// O dono do banco ignora o isolamento entre usuários: o app só pode usar o papel restrito.
const usuario = (() => { try { return new URL(env.DATABASE_URL).username; } catch { return null; } })();
if (usuario !== "granofy_app") novos.DATABASE_URL = await configurarPapel(env.DATABASE_URL_DIRETA);
for (const k of ["BETTER_AUTH_SECRET", "CHAVE_CAMPOS"]) if (!env[k]) novos[k] = randomBytes(32).toString("base64");
gravarNoEnv(novos, ARQUIVO);
const final = { ...env, ...novos };
const faltam = ["BETTER_AUTH_URL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "ADMIN_EMAIL"].filter((k) => !final[k]);
console.log(`Banco pronto. ${Object.keys(novos).length ? `Preenchidos no ${ARQUIVO}: ${Object.keys(novos).join(", ")}.` : "Nenhum segredo foi trocado."}`);
if (final.BETTER_AUTH_URL?.includes("localhost")) console.log("Atenção: BETTER_AUTH_URL ainda aponta para localhost.");
if (faltam.length) console.log(`Ainda falta preencher: ${faltam.join(", ")}.`);
