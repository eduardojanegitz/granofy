/**
 * Define uma senha aleatória para o papel do app e grava DATABASE_URL no .env.
 * Não mostra segredos na tela. Rode depois das migrações: npm run db:role
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import dotenv from "dotenv";
import pg from "pg";

export async function configureRole(ownerUrl) {
  const password = randomBytes(32).toString("hex");
  const c = new pg.Client({ connectionString: ownerUrl });
  await c.connect();
  try {
    // A senha é hexadecimal, gerada aqui: não há texto externo nesta instrução.
    await c.query(`ALTER ROLE granofy_app LOGIN PASSWORD '${password}'`);
  } finally {
    await c.end();
  }
  const url = new URL(ownerUrl);
  url.username = "granofy_app";
  url.password = password;
  // No Neon, o app usa o endereço com pool ("-pooler").
  if (url.hostname.endsWith(".neon.tech") && !url.hostname.includes("-pooler")) url.hostname = url.hostname.replace(/^([^.]+)/, "$1-pooler");
  // Fixa a verificação do certificado: versões futuras do pg afrouxam o "require".
  if (url.searchParams.has("sslmode")) url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
export function writeEnv(values, file = ".env") {
  let text = existsSync(file) ? readFileSync(file, "utf8") : "";
  for (const [k, v] of Object.entries(values)) {
    const line = `${k}="${v}"`;
    const re = new RegExp(`^${k}=.*$`, "m");
    text = re.test(text) ? text.replace(re, () => line) : `${text}${text && !text.endsWith("\n") ? "\n" : ""}${line}\n`;
  }
  writeFileSync(file, text, { mode: 0o600 });
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  dotenv.config({ quiet: true });
  if (!process.env.DIRECT_DATABASE_URL) { console.error("Falta DIRECT_DATABASE_URL no .env"); process.exit(1); }
  writeEnv({ DATABASE_URL: await configureRole(process.env.DIRECT_DATABASE_URL) });
  console.log("Papel do app configurado. DATABASE_URL foi gravada no .env.");
}
