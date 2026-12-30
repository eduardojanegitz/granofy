/** Gera os segredos que faltam no .env, sem trocar os que já existem e sem mostrar nada. */
import { randomBytes } from "node:crypto";
import dotenv from "dotenv";
import { writeEnv } from "./app-role.mjs";
const current = dotenv.config({ quiet: true }).parsed ?? {};
const added = {};
for (const k of ["BETTER_AUTH_SECRET", "FIELD_ENCRYPTION_KEY"]) if (!current[k]) added[k] = randomBytes(32).toString("base64");
writeEnv(added);
console.log(Object.keys(added).length ? `Gerados: ${Object.keys(added).join(", ")}` : "Nada a gerar.");
