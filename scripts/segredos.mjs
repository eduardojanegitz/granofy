/** Gera os segredos que faltam no .env, sem trocar os que já existem e sem mostrar nada. */
import { randomBytes } from "node:crypto";
import dotenv from "dotenv";
import { gravarNoEnv } from "./papel-do-app.mjs";
const atual = dotenv.config({ quiet: true }).parsed ?? {};
const novos = {};
for (const k of ["BETTER_AUTH_SECRET", "CHAVE_CAMPOS"]) if (!atual[k]) novos[k] = randomBytes(32).toString("base64");
gravarNoEnv(novos);
console.log(Object.keys(novos).length ? `Gerados: ${Object.keys(novos).join(", ")}` : "Nada a gerar.");
